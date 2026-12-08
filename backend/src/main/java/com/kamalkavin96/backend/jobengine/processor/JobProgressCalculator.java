package com.kamalkavin96.backend.jobengine.processor;

import java.util.List;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.jobengine.entity.JobStepEntity;

@Component
public class JobProgressCalculator {

    public int calculateProgress(
            List<JobStepEntity> steps) {

        long totalWeight = steps.stream()
                .mapToLong(JobStepEntity::getProgressWeight)
                .sum();

        if (totalWeight <= 0) {
            return 0;
        }

        long completedWeight = steps.stream()
                .filter(step -> step.getStatus().isSuccessful())
                .mapToLong(JobStepEntity::getProgressWeight)
                .sum();

        return (int) Math.min(
                100,
                completedWeight * 100 / totalWeight);
    }

    public int calculateCompletedSteps(
            List<JobStepEntity> steps) {

        return (int) steps.stream()
                .filter(step -> step.getStatus().isSuccessful())
                .count();
    }

    public boolean isCompleted(
            List<JobStepEntity> steps) {

        return !steps.isEmpty()
                && steps.stream()
                        .allMatch(step -> step.getStatus().isSuccessful());
    }
}