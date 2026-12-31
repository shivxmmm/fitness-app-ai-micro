package com.fitness.activityservice.service;

import com.fitness.activityservice.model.Activity;
import com.fitness.activityservice.model.OutboxEvent;
import com.fitness.activityservice.model.OutboxStatus;
import com.fitness.activityservice.repository.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class OutboxPublisherService {

    private static final int DEFAULT_MAX_RETRIES = 5;
    private static final long BASE_BACKOFF_SECONDS = 5;

    private final OutboxEventRepository outboxEventRepository;
    private final RabbitTemplate rabbitTemplate;

    public OutboxEvent enqueue(Activity activity, String exchange, String routingKey) {
        OutboxEvent event = OutboxEvent.builder()
                .aggregateId(activity.getId())
                .exchange(exchange)
                .routingKey(routingKey)
                .payload(activity)
                .status(OutboxStatus.PENDING)
                .retryCount(0)
                .maxRetries(DEFAULT_MAX_RETRIES)
                .nextAttemptAt(LocalDateTime.now())
                .build();
        return outboxEventRepository.save(event);
    }

    public void publishNowOrDefer(OutboxEvent event) {
        try {
            rabbitTemplate.convertAndSend(event.getExchange(), event.getRoutingKey(), event.getPayload());
            event.setStatus(OutboxStatus.PUBLISHED);
            event.setLastError(null);
            outboxEventRepository.save(event);
            log.debug("Published outbox event {} for activity {}", event.getId(), event.getAggregateId());
        } catch (Exception e) {
            int nextRetry = event.getRetryCount() + 1;
            event.setRetryCount(nextRetry);
            event.setLastError(e.getMessage());

            if (nextRetry >= event.getMaxRetries()) {
                event.setStatus(OutboxStatus.FAILED);
                log.error("Outbox event {} for activity {} permanently failed after {} attempts",
                        event.getId(), event.getAggregateId(), nextRetry, e);
            } else {
                long delaySeconds = BASE_BACKOFF_SECONDS * (1L << Math.min(nextRetry - 1, 6));
                event.setNextAttemptAt(LocalDateTime.now().plusSeconds(delaySeconds));
                log.warn("Failed to publish outbox event {} for activity {} (attempt {}/{}). Retrying in {}s",
                        event.getId(), event.getAggregateId(), nextRetry, event.getMaxRetries(), delaySeconds, e);
            }
            outboxEventRepository.save(event);
        }
    }

    @Scheduled(fixedDelay = 5000)
    public void processPendingEvents() {
        List<OutboxEvent> pendingEvents = outboxEventRepository
                .findTop50ByStatusAndNextAttemptAtLessThanEqualOrderByCreatedAtAsc(
                        OutboxStatus.PENDING, LocalDateTime.now());
        if (pendingEvents.isEmpty()) {
            return;
        }
        log.info("Retrying {} pending outbox event(s)", pendingEvents.size());
        for (OutboxEvent event : pendingEvents) {
            publishNowOrDefer(event);
        }
    }
}
