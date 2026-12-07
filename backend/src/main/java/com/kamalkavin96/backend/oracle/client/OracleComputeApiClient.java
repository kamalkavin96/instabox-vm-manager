package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.kamalkavin96.backend.oracle.dto.request.compute.*;

import com.oracle.bmc.auth.AuthenticationDetailsProvider;
import com.oracle.bmc.core.ComputeClient;
import com.oracle.bmc.core.VirtualNetworkClient;

import com.oracle.bmc.core.model.*;
import com.oracle.bmc.core.requests.*;
import com.oracle.bmc.core.responses.*;

import com.oracle.bmc.identity.IdentityClient;
import com.oracle.bmc.identity.requests.*;
import com.oracle.bmc.identity.model.AvailabilityDomain;

import com.oracle.bmc.model.BmcException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;

import java.util.*;

@Component
@Slf4j
@RequiredArgsConstructor
public class OracleComputeApiClient {

    private final OracleClientFactory clientFactory;

    private final OracleCredentialService credentialService;

    private AuthenticationDetailsProvider provider(
            String tenancyId) {

        return credentialService
                .getAuthenticationProvider(tenancyId);
    }

    private ComputeClient compute(
            String tenancyId,
            String region) {

        return clientFactory.createComputeClient(
                provider(tenancyId),
                region
        );
    }

    private VirtualNetworkClient network(
            String tenancyId,
            String region) {

        return clientFactory.createVirtualNetworkClient(
                provider(tenancyId),
                region
        );
    }

    // --------------------------------------------------
    // List Instances
    // --------------------------------------------------

    public List<Instance> getInstances(
            String tenancyId,
            String compartmentId,
            String region) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            List<Instance> instances = new ArrayList<>();

            for (Instance instance :
                    client.getPaginators().listInstancesRecordIterator(
                            ListInstancesRequest.builder()
                                    .compartmentId(compartmentId)
                                    .build()
                    )) {

                instances.add(instance);
            }

            return instances;
        }
    }

    // --------------------------------------------------
    // Get Instance
    // --------------------------------------------------

    public Instance getInstance(
            String tenancyId,
            String region,
            String instanceId) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            return client.getInstance(
                    GetInstanceRequest.builder()
                            .instanceId(instanceId)
                            .build()
            ).getInstance();
        }
    }

    // --------------------------------------------------
    // Create Instance
    // --------------------------------------------------

    public Instance createInstance(
            String tenancyId,
            OracleInstanceCreateRequest request) {

        try (ComputeClient client =
                     compute(tenancyId, request.region())) {

            LaunchInstanceDetails.Builder details =
                    LaunchInstanceDetails.builder()
                            .compartmentId(request.compartmentId())
                            .availabilityDomain(request.availabilityDomain())
                            .displayName(request.displayName())
                            .shape(request.shape())
                            .sourceDetails(
                                    InstanceSourceViaImageDetails.builder()
                                            .imageId(request.imageId())
                                            .bootVolumeSizeInGBs(
                                                    request.bootVolumeSizeInGBs()
                                            )
                                            .build()
                            )
                            .createVnicDetails(
                                    CreateVnicDetails.builder()
                                            .subnetId(request.subnetId())
                                            .assignPublicIp(
                                                    Boolean.TRUE.equals(
                                                            request.assignPublicIp()
                                                    )
                                            )
                                            .build()
                            )
                            .metadata(
                                    Map.of(
                                            "ssh_authorized_keys",
                                            request.sshPublicKey()
                                    )
                            );

            if (request.faultDomain() != null) {

                details.faultDomain(request.faultDomain());
            }

            if (request.ocpus() != null
                    && request.memoryInGBs() != null) {

                details.shapeConfig(
                        LaunchInstanceShapeConfigDetails.builder()
                                .ocpus(request.ocpus())
                                .memoryInGBs(request.memoryInGBs())
                                .build()
                );
            }

            if (request.freeformTags() != null) {

                details.freeformTags(request.freeformTags());
            }

            if (request.definedTags() != null) {

                details.definedTags(request.definedTags());
            }

            return client.launchInstance(
                    LaunchInstanceRequest.builder()
                            .launchInstanceDetails(details.build())
                            .opcRetryToken(UUID.randomUUID().toString())
                            .build()
            ).getInstance();
        }
    }

    // --------------------------------------------------
    // Update Instance
    // --------------------------------------------------

    public Instance updateInstance(
            String tenancyId,
            String region,
            String instanceId,
            OracleInstanceUpdateRequest request) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            GetInstanceResponse existing =
                    client.getInstance(
                            GetInstanceRequest.builder()
                                    .instanceId(instanceId)
                                    .build()
                    );

            UpdateInstanceDetails.Builder details =
                    UpdateInstanceDetails.builder();

            if (request.displayName() != null) {

                details.displayName(request.displayName());
            }

            if (request.shape() != null) {

                details.shape(request.shape());
            }

            if (request.ocpus() != null
                    && request.memoryInGBs() != null) {

                details.shapeConfig(
                        UpdateInstanceShapeConfigDetails.builder()
                                .ocpus(request.ocpus())
                                .memoryInGBs(request.memoryInGBs())
                                .build()
                );
            }

            if (request.freeformTags() != null) {

                details.freeformTags(request.freeformTags());
            }

            if (request.definedTags() != null) {

                details.definedTags(request.definedTags());
            }

            return client.updateInstance(
                    UpdateInstanceRequest.builder()
                            .instanceId(instanceId)
                            .ifMatch(existing.getEtag())
                            .updateInstanceDetails(details.build())
                            .build()
            ).getInstance();
        }
    }

    // --------------------------------------------------
    // Lifecycle Operations
    // --------------------------------------------------

    public Instance executeAction(
            String tenancyId,
            String region,
            String instanceId,
            OracleInstanceAction action) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            return client.instanceAction(
                    InstanceActionRequest.builder()
                            .instanceId(instanceId)
                            .action(action.name())
                            .build()
            ).getInstance();
        }
    }

    // --------------------------------------------------
    // Terminate Instance
    // --------------------------------------------------

    public void terminateInstance(
            String tenancyId,
            String region,
            String instanceId,
            boolean preserveBootVolume) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            client.terminateInstance(
                    TerminateInstanceRequest.builder()
                            .instanceId(instanceId)
                            .preserveBootVolume(preserveBootVolume)
                            .build()
            );
        }
    }

    // --------------------------------------------------
    // VNIC and IP Addresses
    // --------------------------------------------------

    public List<Vnic> getInstanceVnics(
            String tenancyId,
            String compartmentId,
            String region,
            String instanceId) {

        try (
                ComputeClient computeClient =
                        compute(tenancyId, region);

                VirtualNetworkClient networkClient =
                        network(tenancyId, region)
        ) {

            List<Vnic> vnics = new ArrayList<>();

            for (VnicAttachment attachment :
                    computeClient.getPaginators()
                            .listVnicAttachmentsRecordIterator(
                                    ListVnicAttachmentsRequest.builder()
                                            .compartmentId(compartmentId)
                                            .instanceId(instanceId)
                                            .build()
                            )) {

                if (attachment.getLifecycleState()
                        != VnicAttachment.LifecycleState.Attached) {

                    continue;
                }

                Vnic vnic = networkClient.getVnic(
                        GetVnicRequest.builder()
                                .vnicId(attachment.getVnicId())
                                .build()
                ).getVnic();

                vnics.add(vnic);
            }

            return vnics;

        } catch (BmcException exception) {

            // Do not fail instance synchronization just because
            // network permissions or VNIC availability differ.

            if (exception.getStatusCode() == 403
                    || exception.getStatusCode() == 404) {

                log.warn(
                        "VNIC information unavailable for instance {}",
                        instanceId
                );

                return null;
            }

            throw exception;
        }
    }

    // --------------------------------------------------
    // Availability Domains
    // --------------------------------------------------

    public List<AvailabilityDomain> getAvailabilityDomains(
            String tenancyId,
            String region) {

        try (IdentityClient client =
                     clientFactory.createRegionalIdentityClient(
                             provider(tenancyId),
                             region
                     )) {

            return client.listAvailabilityDomains(
                    ListAvailabilityDomainsRequest.builder()
                            .compartmentId(tenancyId)
                            .build()
            ).getItems();
        }
    }

    // --------------------------------------------------
    // Fault Domains
    // --------------------------------------------------

    public List<?> getFaultDomains(
            String tenancyId,
            String region,
            String availabilityDomain) {

        try (IdentityClient client =
                     clientFactory.createRegionalIdentityClient(
                             provider(tenancyId),
                             region
                     )) {

            return client.listFaultDomains(
                    ListFaultDomainsRequest.builder()
                            .compartmentId(tenancyId)
                            .availabilityDomain(availabilityDomain)
                            .build()
            ).getItems();
        }
    }

    // --------------------------------------------------
    // Compute Shapes
    // --------------------------------------------------

    public List<Shape> getShapes(
            String tenancyId,
            String compartmentId,
            String region,
            String availabilityDomain,
            String imageId) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            List<Shape> shapes = new ArrayList<>();

            for (Shape shape :
                    client.getPaginators().listShapesRecordIterator(
                            ListShapesRequest.builder()
                                    .compartmentId(compartmentId)
                                    .availabilityDomain(availabilityDomain)
                                    .imageId(imageId)
                                    .build()
                    )) {

                shapes.add(shape);
            }

            return shapes;
        }
    }

    // --------------------------------------------------
    // Operating System Images
    // --------------------------------------------------

    public List<Image> getImages(
            String tenancyId,
            String compartmentId,
            String region,
            String shape) {

        try (ComputeClient client =
                     compute(tenancyId, region)) {

            List<Image> images = new ArrayList<>();

            for (Image image :
                    client.getPaginators().listImagesRecordIterator(
                            ListImagesRequest.builder()
                                    .compartmentId(compartmentId)
                                    .shape(shape)
                                    .build()
                    )) {

                if (image.getLifecycleState()
                        == Image.LifecycleState.Available) {

                    images.add(image);
                }
            }

            return images;
        }
    }

    // --------------------------------------------------
    // VCNs
    // --------------------------------------------------

    public List<Vcn> getVcns(
            String tenancyId,
            String compartmentId,
            String region) {

        try (VirtualNetworkClient client =
                     network(tenancyId, region)) {

            List<Vcn> vcns = new ArrayList<>();

            client.getPaginators()
                    .listVcnsRecordIterator(
                            ListVcnsRequest.builder()
                                    .compartmentId(compartmentId)
                                    .build()
                    )
                    .forEach(vcns::add);

            return vcns;
        }
    }

    // --------------------------------------------------
    // Subnets
    // --------------------------------------------------

    public List<Subnet> getSubnets(
            String tenancyId,
            String compartmentId,
            String region,
            String vcnId) {

        try (VirtualNetworkClient client =
                     network(tenancyId, region)) {

            List<Subnet> subnets = new ArrayList<>();

            client.getPaginators()
                    .listSubnetsRecordIterator(
                            ListSubnetsRequest.builder()
                                    .compartmentId(compartmentId)
                                    .vcnId(vcnId)
                                    .build()
                    )
                    .forEach(subnets::add);

            return subnets;
        }
    }
}