package com.kamalkavin96.backend.oracle.workspace;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.kamalkavin96.backend.oracle.repository.OracleInstanceRepository;
import com.oracle.bmc.core.VirtualNetworkClient;
import com.oracle.bmc.core.model.*;
import com.oracle.bmc.core.requests.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OracleNetworkService {
    private final OracleClientFactory clients;
    private final OracleCredentialService credentials;
    private final OracleSshService ssh;
    private final OracleInstanceRepository instances;
    public record Rule(String direction,String policy,String protocol,String peer,String peerType,Integer min,Integer max,boolean stateless){}
    public record Interface(String region,String vnicId,String name,String publicIp,String privateIp,String subnetId,String subnetName,String cidr,String vcnId,String vcnName,String routeTableId,List<?> routes,List<Rule> rules,List<String> securityListIds,List<String> nsgIds,boolean publicIpProhibited){}
    public record Host(String id,String name,String compartmentId,String region,String state,String publicIp,String privateIp,String subnetId){}
    public List<Host> inventory(String tenancy,String compartment){
        var list=compartment==null?instances.findByTenancyIdOrderByDisplayNameAsc(tenancy):instances.findByTenancyIdAndCompartmentIdOrderByDisplayNameAsc(tenancy,compartment);
        return list.stream().filter(x->!"TERMINATED".equals(x.getLifecycleState()))
            .map(x->new Host(x.getInstanceId(),x.getDisplayName(),x.getCompartmentId(),x.getRegion(),x.getLifecycleState(),x.getPublicIp(),x.getPrivateIp(),x.getSubnetId())).toList();
    }
    private Rule rule(String direction,String policy,String protocol,String peer,String peerType,TcpOptions tcp,UdpOptions udp,Boolean stateless){
        PortRange range=tcp!=null?tcp.getDestinationPortRange():udp!=null?udp.getDestinationPortRange():null;
        return new Rule(direction,policy,protocol,peer,peerType,range==null?null:range.getMin(),range==null?null:range.getMax(),Boolean.TRUE.equals(stateless));
    }
    public List<Interface> inspect(String tenancy,String id){
        var vm=ssh.instance(tenancy,id);
        Set<String> ids=new LinkedHashSet<>();
        // Fetch current attachments, rather than trusting the stored primary interface alone.
        var provider=credentials.getAuthenticationProvider(tenancy);
        try(var compute=clients.createComputeClient(provider,vm.getRegion())){
            for(var a:compute.getPaginators().listVnicAttachmentsRecordIterator(ListVnicAttachmentsRequest.builder()
                .compartmentId(vm.getCompartmentId()).instanceId(id).build())){
                if(a.getVnicId()!=null && "ATTACHED".equals(a.getLifecycleState().getValue()))ids.add(a.getVnicId());
            }
        }
        List<Interface> result=new ArrayList<>();
        try(VirtualNetworkClient api=clients.createVirtualNetworkClient(provider,vm.getRegion())){
            for(String vnicId:ids){
                Vnic v=api.getVnic(GetVnicRequest.builder().vnicId(vnicId).build()).getVnic();
                if(v.getSubnetId()==null)continue;
                Subnet subnet=api.getSubnet(GetSubnetRequest.builder().subnetId(v.getSubnetId()).build()).getSubnet();
                Vcn vcn=api.getVcn(GetVcnRequest.builder().vcnId(subnet.getVcnId()).build()).getVcn();
                List<Rule> rules=new ArrayList<>();
                for(String listId:subnet.getSecurityListIds()){
                    SecurityList list=api.getSecurityList(GetSecurityListRequest.builder().securityListId(listId).build()).getSecurityList();
                    for(var r:list.getIngressSecurityRules())rules.add(rule("INGRESS","Security list: "+list.getDisplayName(),r.getProtocol(),r.getSource(),String.valueOf(r.getSourceType()),r.getTcpOptions(),r.getUdpOptions(),r.getIsStateless()));
                    for(var r:list.getEgressSecurityRules())rules.add(rule("EGRESS","Security list: "+list.getDisplayName(),r.getProtocol(),r.getDestination(),String.valueOf(r.getDestinationType()),r.getTcpOptions(),r.getUdpOptions(),r.getIsStateless()));
                }
                if(v.getNsgIds()!=null)for(String nsg:v.getNsgIds()){
                    String page=null;
                    do{
                        var response=api.listNetworkSecurityGroupSecurityRules(ListNetworkSecurityGroupSecurityRulesRequest.builder().networkSecurityGroupId(nsg).page(page).build());
                        for(var r:response.getItems()){
                            boolean ingress="INGRESS".equals(r.getDirection().getValue());
                            rules.add(rule(ingress?"INGRESS":"EGRESS","NSG: "+nsg,r.getProtocol(),ingress?r.getSource():r.getDestination(),
                                ingress?String.valueOf(r.getSourceType()):String.valueOf(r.getDestinationType()),r.getTcpOptions(),r.getUdpOptions(),r.getIsStateless()));
                        }
                        page=response.getOpcNextPage();
                    }while(page!=null);
                }
                String routeId=subnet.getRouteTableId();
                List<?> routes=routeId==null?List.of():api.getRouteTable(GetRouteTableRequest.builder().rtId(routeId).build()).getRouteTable().getRouteRules().stream().map(r->{
                    Map<String,Object> fields=new LinkedHashMap<>();fields.put("destination",r.getDestination());fields.put("destinationType",r.getDestinationType());fields.put("target",r.getNetworkEntityId());return fields;
                }).toList();
                result.add(new Interface(vm.getRegion(),vnicId,v.getDisplayName(),v.getPublicIp(),v.getPrivateIp(),subnet.getId(),subnet.getDisplayName(),subnet.getCidrBlock(),vcn.getId(),vcn.getDisplayName(),routeId,routes,rules,subnet.getSecurityListIds()==null?List.of():subnet.getSecurityListIds(),v.getNsgIds()==null?List.of():v.getNsgIds(),Boolean.TRUE.equals(subnet.getProhibitPublicIpOnVnic())));
            }
        }
        return result;
    }
}
