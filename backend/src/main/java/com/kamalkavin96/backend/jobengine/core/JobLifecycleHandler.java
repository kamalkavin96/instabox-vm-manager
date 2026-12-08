package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.lifecycle.JobLifecycleContext;

public interface JobLifecycleHandler {

    String getJobType();

    int getJobVersion();

    default void onCompleted(JobLifecycleContext context) {
    }

    default void onFailed(JobLifecycleContext context) {
    }

    default void onCancelled(JobLifecycleContext context) {
    }

    default void onPaused(JobLifecycleContext context) {
    }

    default void onResumed(JobLifecycleContext context) {
    }

    default void onRecoveryRequired(JobLifecycleContext context) {
    }
}