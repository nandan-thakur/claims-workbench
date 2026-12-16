package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.ClaimActionRequests.SendRepairerMessageRequest;
import com.protectyou.claims.api.dto.ClaimActionRequests.SimulateInboundReplyRequest;
import com.protectyou.claims.api.dto.RepairerMessageDto;
import com.protectyou.claims.repairer.RepairerMessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/claims/{claimId}/messages")
public class RepairerMessageController {

    private final RepairerMessageService messageService;
    private final ClaimMapper mapper;

    public RepairerMessageController(RepairerMessageService messageService, ClaimMapper mapper) {
        this.messageService = messageService;
        this.mapper = mapper;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public RepairerMessageDto sendMessage(
            @PathVariable Long claimId,
            @Valid @RequestBody SendRepairerMessageRequest request
    ) {
        return mapper.toMessageDto(
                messageService.queueOutbound(claimId, request.senderName(), request.subject(), request.body()));
    }

    @PostMapping("/{messageId}/retry")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public RepairerMessageDto retryMessage(
            @PathVariable Long claimId,
            @PathVariable Long messageId
    ) {
        return mapper.toMessageDto(messageService.retry(claimId, messageId));
    }

    @PostMapping("/simulate-inbound")
    @ResponseStatus(HttpStatus.CREATED)
    public RepairerMessageDto simulateInbound(
            @PathVariable Long claimId,
            @Valid @RequestBody SimulateInboundReplyRequest request
    ) {
        return mapper.toMessageDto(
                messageService.simulateInbound(claimId, request.subject(), request.body()));
    }
}
