package com.kamalkavin96.backend.huggingface.dto.request.repository;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum HuggingFaceRepositoryType {

    MODEL("model", "models"),
    DATASET("dataset", "datasets"),
    SPACE("space", "spaces");

    private final String type;
    private final String path;
}