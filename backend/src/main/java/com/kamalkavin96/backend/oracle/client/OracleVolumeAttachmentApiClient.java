package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.kamalkavin96.backend.oracle.entity.OracleStorageEntity;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;
import com.kamalkavin96.backend.oracle.dto.request.storage.OracleVolumeAttachRequest;

import com.oracle.bmc.core.ComputeClient;
import com.oracle.bmc.core.model.*;
import com.oracle.bmc.core.requests.*;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.*;

@Component
@RequiredArgsConstructor
public class OracleVolumeAttachmentApiClient {

    private final OracleClientFactory clientFactory;

    private final OracleCredentialService credentialService;


    private ComputeClient client(
            OracleStorageEntity volume) {

        return clientFactory.createComputeClient(

                credentialService.getAuthenticationProvider(
                        volume.getTenancyId()
                ),

                volume.getRegion()
        );
    }


    public List<Map<String, Object>> getAttachments(

            OracleStorageEntity volume,

            String instanceCompartmentId) {

        List<Map<String, Object>> attachments =
                new ArrayList<>();

        try (ComputeClient client = client(volume)) {

            if (volume.getResourceType()
                    == OracleStorageType.BLOCK_VOLUME) {

                for (VolumeAttachment attachment :
                        client.getPaginators()
                                .listVolumeAttachmentsRecordIterator(

                                        ListVolumeAttachmentsRequest.builder()

                                                .compartmentId(
                                                        instanceCompartmentId
                                                )

                                                .volumeId(
                                                        volume.getResourceId()
                                                )

                                                .build()
                                )) {

                    attachments.add(toMap(attachment));
                }

            } else if (volume.getResourceType()
                    == OracleStorageType.BOOT_VOLUME) {

                for (BootVolumeAttachment attachment :
                        client.getPaginators()
                                .listBootVolumeAttachmentsRecordIterator(

                                        ListBootVolumeAttachmentsRequest.builder()

                                                .compartmentId(
                                                        instanceCompartmentId
                                                )

                                                .availabilityDomain(
                                                        volume.getAvailabilityDomain()
                                                )

                                                .bootVolumeId(
                                                        volume.getResourceId()
                                                )

                                                .build()
                                )) {

                    Map<String, Object> data =
                            new LinkedHashMap<>();

                    data.put("id", attachment.getId());

                    data.put(
                            "instanceId",
                            attachment.getInstanceId()
                    );

                    data.put(
                            "volumeId",
                            attachment.getBootVolumeId()
                    );

                    data.put(
                            "lifecycleState",
                            attachment.getLifecycleState().getValue()
                    );

                    data.put("attachmentType", "BOOT");

                    attachments.add(data);
                }
            } else {

                throw new IllegalArgumentException(
                        "Resource is not a volume"
                );
            }
        }

        return attachments;
    }


    public Map<String, Object> attachVolume(

            OracleStorageEntity volume,

            OracleVolumeAttachRequest request,

            String retryToken) {

        if (volume.getResourceType()
                != OracleStorageType.BLOCK_VOLUME) {

            throw new IllegalArgumentException(
                    "This operation supports block volumes only"
            );
        }

        try (ComputeClient client = client(volume)) {

            VolumeAttachment attachment = client.attachVolume(

                    AttachVolumeRequest.builder()

                            .attachVolumeDetails(

                                    AttachParavirtualizedVolumeDetails.builder()

                                            .volumeId(volume.getResourceId())

                                            .instanceId(request.instanceId())

                                            .displayName(request.displayName())

                                            .isReadOnly(
                                                    Boolean.TRUE.equals(
                                                            request.readOnly()
                                                    )
                                            )

                                            .isShareable(
                                                    Boolean.TRUE.equals(
                                                            request.shareable()
                                                    )
                                            )

                                            .build()
                            )

                            .opcRetryToken(retryToken)

                            .build()

            ).getVolumeAttachment();

            return toMap(attachment);
        }
    }


    public void detachVolume(

            OracleStorageEntity volume,

            String attachmentId) {

        if (volume.getResourceType()
                != OracleStorageType.BLOCK_VOLUME) {

            throw new IllegalArgumentException(
                    "Boot volume detachment requires a separate workflow"
            );
        }

        try (ComputeClient client = client(volume)) {

            var response = client.getVolumeAttachment(

                    GetVolumeAttachmentRequest.builder()

                            .volumeAttachmentId(attachmentId)

                            .build()
            );

            VolumeAttachment attachment =
                    response.getVolumeAttachment();

            if (!volume.getResourceId()
                    .equals(attachment.getVolumeId())) {

                throw new IllegalArgumentException(
                        "Attachment does not belong to this volume"
                );
            }

            client.detachVolume(

                    DetachVolumeRequest.builder()

                            .volumeAttachmentId(attachmentId)

                            .ifMatch(response.getEtag())

                            .build()
            );
        }
    }


    private Map<String, Object> toMap(
            VolumeAttachment attachment) {

        Map<String, Object> data =
                new LinkedHashMap<>();

        data.put("id", attachment.getId());

        data.put("displayName", attachment.getDisplayName());

        data.put("instanceId", attachment.getInstanceId());

        data.put("volumeId", attachment.getVolumeId());

        data.put(
                "lifecycleState",
                attachment.getLifecycleState().getValue()
        );

        data.put("readOnly", attachment.getIsReadOnly());

        data.put("shareable", attachment.getIsShareable());

        data.put("device", attachment.getDevice());

        return data;
    }
}