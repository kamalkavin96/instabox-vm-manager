package com.kamalkavin96.backend.instabox.filemanager.utils;

import java.util.ArrayDeque;
import java.util.Deque;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class RemotePathUtils {

    private RemotePathUtils() {
    }

    public static String normalize(String path) {

        if (path == null || path.isBlank()) {

            throw badRequest("Path is required");
        }

        if (path.length() > 4096
                || !path.startsWith("/")
                || path.indexOf('\0') >= 0) {

            throw badRequest("Invalid remote path");
        }

        Deque<String> segments = new ArrayDeque<>();

        for (String segment : path.split("/")) {

            if (segment.isEmpty() || ".".equals(segment)) {

                continue;
            }

            if ("..".equals(segment)) {

                if (segments.isEmpty()) {

                    throw badRequest(
                            "Path cannot navigate above root");
                }

                segments.removeLast();

                continue;
            }

            segments.addLast(segment);
        }

        return "/" + String.join("/", segments);
    }

    public static String join(String directory, String name) {

        validateName(name);

        String parent = normalize(directory);

        return "/".equals(parent)
                ? "/" + name
                : parent + "/" + name;
    }

    public static String parent(String path) {

        String normalized = normalize(path);

        if ("/".equals(normalized)) {

            return "/";
        }

        int index = normalized.lastIndexOf('/');

        return index == 0
                ? "/"
                : normalized.substring(0, index);
    }

    public static String name(String path) {

        String normalized = normalize(path);

        if ("/".equals(normalized)) {

            return "/";
        }

        return normalized.substring(
                normalized.lastIndexOf('/') + 1);
    }

    public static String extension(String name) {

        if (name == null) {

            return "";
        }

        int index = name.lastIndexOf('.');

        if (index <= 0 || index == name.length() - 1) {

            return "";
        }

        return name.substring(index + 1)
                .toLowerCase(java.util.Locale.ROOT);
    }

    public static void validateName(String name) {

        if (name == null
                || name.isBlank()
                || ".".equals(name)
                || "..".equals(name)
                || name.contains("/")
                || name.indexOf('\0') >= 0
                || name.getBytes(
                        java.nio.charset.StandardCharsets.UTF_8
                ).length > 255) {

            throw badRequest("Invalid file or directory name");
        }
    }

    public static boolean isWithinRoot(
            String rootPath,
            String targetPath) {

        String root = normalize(rootPath);

        String target = normalize(targetPath);

        return "/".equals(root)
                || target.equals(root)
                || target.startsWith(root + "/");
    }

    public static void requireWithinRoot(
            String rootPath,
            String targetPath) {

        if (!isWithinRoot(rootPath, targetPath)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Path is outside the permitted filesystem");
        }
    }

    public static void requireNotRoot(
            String rootPath,
            String targetPath) {

        if (normalize(rootPath).equals(normalize(targetPath))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Root directory cannot be modified");
        }
    }

    private static ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message);
    }
}