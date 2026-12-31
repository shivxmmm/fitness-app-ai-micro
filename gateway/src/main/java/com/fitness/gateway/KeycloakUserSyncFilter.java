package com.fitness.gateway;

import com.fitness.gateway.user.RegisterRequest;
import com.fitness.gateway.user.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
@Slf4j
@RequiredArgsConstructor
public class KeycloakUserSyncFilter implements GlobalFilter, Ordered {
    private static final String USER_ID_HEADER = "X-User-ID";
    private final UserService userService;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .map(SecurityContext::getAuthentication)
                .filter(JwtAuthenticationToken.class::isInstance)
                .cast(JwtAuthenticationToken.class)
                .map(JwtAuthenticationToken::getToken)
                .flatMap(jwt -> syncAndForward(exchange, chain, jwt))
                .switchIfEmpty(Mono.defer(() -> {
                    // Never trust a client-supplied X-User-ID header when there is no verified JWT
                    ServerHttpRequest sanitized = exchange.getRequest().mutate()
                            .headers(headers -> headers.remove(USER_ID_HEADER))
                            .build();
                    return chain.filter(exchange.mutate().request(sanitized).build());
                }));
    }

    private Mono<Void> syncAndForward(ServerWebExchange exchange, GatewayFilterChain chain, Jwt jwt) {
        String keycloakId = jwt.getSubject();
        if (keycloakId == null || keycloakId.isBlank()) {
            log.warn("Verified JWT is missing subject (sub) claim");
            ServerHttpRequest sanitized = exchange.getRequest().mutate()
                    .headers(headers -> headers.remove(USER_ID_HEADER))
                    .build();
            return chain.filter(exchange.mutate().request(sanitized).build());
        }

        RegisterRequest registerRequest = buildRegisterRequest(jwt, keycloakId);

        return userService.validateUser(keycloakId)
                .flatMap(exists -> {
                    if (!exists) {
                        return userService.registerUser(registerRequest).then();
                    }
                    log.debug("User {} already exists, skipping sync.", keycloakId);
                    return Mono.empty();
                })
                .then(Mono.defer(() -> {
                    // Always overwrite any incoming X-User-ID with the verified JWT subject
                    ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                            .headers(headers -> headers.set(USER_ID_HEADER, keycloakId))
                            .build();
                    return chain.filter(exchange.mutate().request(mutatedRequest).build());
                }));
    }

    private RegisterRequest buildRegisterRequest(Jwt jwt, String keycloakId) {
        RegisterRequest registerRequest = new RegisterRequest();
        registerRequest.setKeycloakId(keycloakId);
        registerRequest.setEmail(jwt.getClaimAsString("email"));
        registerRequest.setFirstName(jwt.getClaimAsString("given_name"));
        registerRequest.setLastName(jwt.getClaimAsString("family_name"));
        return registerRequest;
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }
}
