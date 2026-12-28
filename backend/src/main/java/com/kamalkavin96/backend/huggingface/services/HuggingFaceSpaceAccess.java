package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Resolve credentials only for an inventoried Space belonging to the selected account. */
@Component
public class HuggingFaceSpaceAccess {
    private static final Pattern SEGMENT = Pattern.compile("[A-Za-z0-9_][A-Za-z0-9_.-]{0,95}");
    private final HuggingFaceAccountRepository accounts;
    private final HuggingFaceSpaceRepository spaces;

    public HuggingFaceSpaceAccess(HuggingFaceAccountRepository accounts, HuggingFaceSpaceRepository spaces) {
        this.accounts = accounts;
        this.spaces = spaces;
    }

    public record Target(String repoId, String token) {
        @Override public String toString() { return "SpaceTarget[redacted]"; }
    }

    public Target resolve(String accountId, String owner, String spaceName) {
        if (accountId == null || accountId.isBlank() || accountId.length() > 256
                || !validSegment(owner) || !validSegment(spaceName))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Space identifier");
        String repoId = owner + "/" + spaceName;
        var account = accounts.findByAccountId(accountId).orElseThrow(HuggingFaceSpaceAccess::notFound);
        if (account.getName() == null || !account.getName().equalsIgnoreCase(owner)
                || spaces.findByAccountIdAndSpaceId(accountId, repoId).isEmpty()) throw notFound();
        if (account.getApiKey() == null || account.getApiKey().isBlank())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Hugging Face account has no configured token");
        return new Target(repoId, account.getApiKey());
    }

    static boolean validSegment(String value) {
        return value != null && SEGMENT.matcher(value).matches() && !value.contains("..") && !value.endsWith(".");
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Space not found for the selected account");
    }
}
