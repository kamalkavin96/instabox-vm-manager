package com.kamalkavin96.backend.jobengine.recovery;

import com.kamalkavin96.backend.jobengine.processor.JobDispatchSignal;
import com.kamalkavin96.backend.jobengine.services.JobRecoveryTransactionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobRecoveryService {

    private final JobRecoveryTransactionService transactionService;
    private final JobDispatchSignal dispatchSignal;

    public int recoverExpiredJobs() {

        List<String> jobIds = transactionService.findRecoverableJobs();

        int recovered = 0;

        for (String jobId : jobIds) {

            try {

                if (transactionService.recoverExpiredJob(jobId)) {

                    recovered++;

                    dispatchSignal.signal(jobId);
                }

            } catch (Exception exception) {

                log.error(
                        "Job recovery failed: jobId={}",
                        jobId,
                        exception);
            }
        }

        return recovered;
    }
}