package com.fitness.gateway;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

@Component
public class RateLimitFilter implements GlobalFilter, Ordered {

    private static final long WINDOW_MILLIS = 60_000L;
    private static final int MAX_TRACKED_KEYS = 10_000;

    private final ConcurrentHashMap<String, WindowCounter> buckets = new ConcurrentHashMap<>();
    private final AtomicLong lastCleanup = new AtomicLong(System.currentTimeMillis());

    @Value("${app.rate-limit.requests-per-minute:60}")
    private int requestsPerMinute;

    @Value("${app.rate-limit.activity-create-per-minute:10}")
    private int activityCreatePerMinute;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();
        if (!path.startsWith("/api/")) {
            return chain.filter(exchange);
        }

        boolean isActivityCreate = HttpMethod.POST.equals(request.getMethod())
                && "/api/activities".equals(path);
        int limit = isActivityCreate ? activityCreatePerMinute : requestsPerMinute;
        String scope = isActivityCreate ? "activity-create:" : "api:";

        return ReactiveSecurityContextHolder.getContext()
                .map(SecurityContext::getAuthentication)
                .filter(JwtAuthenticationToken.class::isInstance)
                .cast(JwtAuthenticationToken.class)
                .map(auth -> auth.getToken().getSubject())
                .defaultIfEmpty(resolveClientIp(request))
                .flatMap(identity -> {
                    long retryAfterSeconds = checkLimit(scope + identity, limit);
                    if (retryAfterSeconds > 0) {
                        return rejectTooManyRequests(exchange.getResponse(), retryAfterSeconds);
                    }
                    return chain.filter(exchange);
                });
    }

    private long checkLimit(String key, int limit) {
        long now = System.currentTimeMillis();
        cleanupIfNeeded(now);

        WindowCounter counter = buckets.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStart >= WINDOW_MILLIS) {
                return new WindowCounter(now, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        if (counter.count.get() > limit) {
            long remainingMs = WINDOW_MILLIS - (now - counter.windowStart);
            return Math.max(1L, (remainingMs + 999L) / 1000L);
        }
        return 0L;
    }

    private void cleanupIfNeeded(long now) {
        long prev = lastCleanup.get();
        if ((now - prev > WINDOW_MILLIS || buckets.size() > MAX_TRACKED_KEYS)
                && lastCleanup.compareAndSet(prev, now)) {
            buckets.entrySet().removeIf(e -> now - e.getValue().windowStart >= WINDOW_MILLIS);
        }
    }

    private String resolveClientIp(ServerHttpRequest request) {
        String forwarded = request.getHeaders().getFirst("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        if (request.getRemoteAddress() != null && request.getRemoteAddress().getAddress() != null) {
            return request.getRemoteAddress().getAddress().getHostAddress();
        }
        return "unknown";
    }

    private Mono<Void> rejectTooManyRequests(ServerHttpResponse response, long retryAfterSeconds) {
        response.setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
        response.getHeaders().set(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String body = String.format("{\"status\":429,\"error\":\"Rate limit exceeded. Try again in %ds.\"}",
                retryAfterSeconds);
        DataBuffer buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 5;
    }

    private record WindowCounter(long windowStart, AtomicInteger count) {
    }
}
