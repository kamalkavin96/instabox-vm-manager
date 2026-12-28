package com.kamalkavin96.backend.tools.useful.dto;

import com.kamalkavin96.backend.tools.apps.dto.AppFilterOption;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class UsefulAppDtos {
    private UsefulAppDtos(){}
    public record Input(String name,String url,String category,List<String> tags,String description,Boolean pinned,
                        Long revision,String logoAction,String logoPngBase64){}
    public record App(UUID id,String name,String url,String category,List<String> tags,String description,boolean pinned,
                      UUID logoVersion,long revision,Instant createdAt,Instant updatedAt){}
    public record Pin(Boolean pinned,Long revision){}
    public record Page(List<App> content,long totalElements,int page,int size,int totalPages){}
    public record Category(String id,String label,String group,long count){}
    public record Catalog(List<Category> categories,long total,long pinned,List<AppFilterOption> tags,long withDescription,long withLogo){}
}
