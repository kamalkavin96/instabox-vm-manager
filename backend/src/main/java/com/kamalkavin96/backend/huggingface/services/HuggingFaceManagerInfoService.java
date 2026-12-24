package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.repository.HuggingFaceBucketRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Local-only resource annotation. No provider API calls or token access. */
@Service
public class HuggingFaceManagerInfoService {
    public record ManagerInfo(String managerAlias, String managerDescription) {}
    private final HuggingFaceBucketRepository buckets;
    private final HuggingFaceSpaceRepository spaces;

    public HuggingFaceManagerInfoService(HuggingFaceBucketRepository buckets, HuggingFaceSpaceRepository spaces) {
        this.buckets = buckets;
        this.spaces = spaces;
    }

    @Transactional
    public ManagerInfo update(String kind, String accountId, String owner, String name, ManagerInfo input) {
        if (input == null) throw bad("Local metadata is required");
        String alias = normalize(input.managerAlias(), 120, false);
        String description = normalize(input.managerDescription(), 2000, true);
        String resourceId = owner + "/" + name;
        int changed = switch (kind) {
            case "spaces" -> spaces.updateManagerInfo(accountId, resourceId, alias, description);
            case "buckets" -> buckets.updateManagerInfo(accountId, resourceId, alias, description);
            default -> throw bad("Unsupported resource type");
        };
        if (changed != 1) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Resource not found in the registered account");
        return new ManagerInfo(alias, description);
    }

    @Transactional
    public void reconcileSpaceRename(String accountId, String oldId, String newId) {
        if (oldId.equals(newId)) return;
        var old = spaces.findByAccountIdAndSpaceId(accountId, oldId);
        if (old.isEmpty()) return; // Stable provider ID was already reconciled by the sync.
        var next = spaces.findByAccountIdAndSpaceId(accountId, newId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Renamed Space must be synchronized first"));
        if (next.getManagerAlias() == null && next.getManagerDescription() == null) {
            spaces.updateManagerInfo(accountId, newId, old.get().getManagerAlias(), old.get().getManagerDescription());
        }
        spaces.deleteByAccountIdAndSpaceId(accountId, oldId);
    }

    private static String normalize(String value, int limit, boolean multiline) {
        if (value == null) return null;
        String normalized = value.strip();
        if (normalized.isEmpty()) return null;
        if (normalized.length() > limit) throw bad("Maximum length is " + limit + " characters");
        if (normalized.codePoints().anyMatch(c -> Character.isISOControl(c)
                && !(multiline && (c == 9 || c == 10 || c == 13))))
            throw bad("Unsupported control character");
        return normalized;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
