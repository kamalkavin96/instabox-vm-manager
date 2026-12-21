package com.kamalkavin96.backend.oracle.network;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.oracle.bmc.core.VirtualNetworkClient;
import com.oracle.bmc.core.model.*;
import com.oracle.bmc.core.requests.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.net.InetAddress;
import java.util.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

@Service
@RequiredArgsConstructor
public class OracleSecurityService {
    private final OracleClientFactory clients;
    private final OracleCredentialService credentials;

    public record Choice(String id,String name,String vcnId,String compartmentId) {}
    public record PolicyChoice(String id,String name,String kind) {}
    public record Page(List<Choice> items,String nextPage) {}
    public record SubnetPolicies(String id,String name,String vcnId,String cidr,List<PolicyChoice> policies) {}
    public record Rule(String id,String direction,String protocol,String peer,String peerType,Integer min,Integer max,
                       Integer sourceMin,Integer sourceMax,Integer icmpType,Integer icmpCode,boolean stateless,
                       String description,boolean editable,String version) {}
    public record Policy(String id,String name,String kind,String vcnId,String version,List<Rule> rules) {}
    public record Mutation(String action,String ruleId,String version,String direction,String protocol,String peer,String peerType,
                           Integer min,Integer max,Integer sourceMin,Integer sourceMax,Integer icmpType,Integer icmpCode,boolean stateless,String description) {}
    private static ResponseStatusException bad(String s){return new ResponseStatusException(HttpStatus.BAD_REQUEST,s);}
    private static ResponseStatusException conflict(){return new ResponseStatusException(HttpStatus.CONFLICT,"Policy changed. Refresh before modifying it.");}
    private VirtualNetworkClient api(String tenancy,String region){
        if(region==null||!region.matches("[a-z0-9-]{2,60}"))throw bad("Invalid region");
        try { com.oracle.bmc.Region.fromRegionId(region); } catch(IllegalArgumentException e){ throw bad("Region is not supported by installed OCI SDK"); }
        return clients.createVirtualNetworkClient(credentials.getAuthenticationProvider(tenancy),region);
    }
    public Page vcns(String tenancy,String region,String compartment,String page){
        try(var api=api(tenancy,region)){
            var result=api.listVcns(ListVcnsRequest.builder().compartmentId(compartment).limit(100).page(page).build());
            return new Page(result.getItems().stream().map(v->new Choice(v.getId(),v.getDisplayName(),v.getId(),v.getCompartmentId())).toList(),result.getOpcNextPage());
        }
    }
    public Page subnets(String tenancy,String region,String compartment,String vcn,String page){
        try(var api=api(tenancy,region)){
            var request=ListSubnetsRequest.builder().compartmentId(compartment).limit(100).page(page);
            if(vcn!=null&&!vcn.isBlank())request.vcnId(vcn);
            var result=api.listSubnets(request.build());
            return new Page(result.getItems().stream().map(v->new Choice(v.getId(),v.getDisplayName(),v.getVcnId(),v.getCompartmentId())).toList(),result.getOpcNextPage());
        }
    }
    public Page nsgs(String tenancy,String region,String compartment,String vcn,String page){
        try(var api=api(tenancy,region)){
            var request=ListNetworkSecurityGroupsRequest.builder().compartmentId(compartment).limit(100).page(page);
            if(vcn!=null&&!vcn.isBlank())request.vcnId(vcn);
            var result=api.listNetworkSecurityGroups(request.build());
            return new Page(result.getItems().stream().map(v->new Choice(v.getId(),v.getDisplayName(),v.getVcnId(),v.getCompartmentId())).toList(),result.getOpcNextPage());
        }
    }
    public SubnetPolicies subnet(String tenancy,String region,String id){
        try(var api=api(tenancy,region)){
            var s=api.getSubnet(GetSubnetRequest.builder().subnetId(id).build()).getSubnet();
            var lists=new ArrayList<PolicyChoice>();
            if(s.getSecurityListIds()!=null)for(var listId:s.getSecurityListIds()){
                var l=api.getSecurityList(GetSecurityListRequest.builder().securityListId(listId).build()).getSecurityList();
                lists.add(new PolicyChoice(l.getId(),l.getDisplayName(),"list"));
            }
            return new SubnetPolicies(s.getId(),s.getDisplayName(),s.getVcnId(),s.getCidrBlock(),lists);
        }
    }
    private static String version(Object rule){
        try{return Base64.getUrlEncoder().withoutPadding().encodeToString(MessageDigest.getInstance("SHA-256").digest(rule.toString().getBytes(StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    private Rule rule(String id,String direction,String protocol,String peer,String type,TcpOptions tcp,UdpOptions udp,IcmpOptions icmp,Boolean stateless,String description,Object original){
        PortRange destination=tcp!=null?tcp.getDestinationPortRange():udp!=null?udp.getDestinationPortRange():null;
        PortRange source=tcp!=null?tcp.getSourcePortRange():udp!=null?udp.getSourcePortRange():null;
        return new Rule(id,direction,protocol,peer,type,destination==null?null:destination.getMin(),destination==null?null:destination.getMax(),
                source==null?null:source.getMin(),source==null?null:source.getMax(),icmp==null?null:icmp.getType(),icmp==null?null:icmp.getCode(),
                Boolean.TRUE.equals(stateless),description,type!=null&&Set.of("CIDR_BLOCK","SERVICE_CIDR_BLOCK","NETWORK_SECURITY_GROUP").contains(type)&&
                protocol!=null&&protocol.matches("all|[0-9]{1,3}"),version(original));
    }
    private List<SecurityRule> nsgRules(VirtualNetworkClient api,String id){
        var rules=new ArrayList<SecurityRule>();
        for(var r:api.getPaginators().listNetworkSecurityGroupSecurityRulesRecordIterator(ListNetworkSecurityGroupSecurityRulesRequest.builder().networkSecurityGroupId(id).build())){
            rules.add(r);if(rules.size()>10000)throw bad("Too many rules");
        }
        return rules;
    }
    public Policy policy(String tenancy,String region,String kind,String id){
        try(var api=api(tenancy,region)){
            var rules=new ArrayList<Rule>();
            if("list".equals(kind)){
                var response=api.getSecurityList(GetSecurityListRequest.builder().securityListId(id).build());
                var l=response.getSecurityList();int i=0;
                for(var r:l.getIngressSecurityRules())rules.add(rule("i"+i++,"INGRESS",r.getProtocol(),r.getSource(),(r.getSourceType()==null?"CIDR_BLOCK":r.getSourceType().getValue()),r.getTcpOptions(),r.getUdpOptions(),r.getIcmpOptions(),r.getIsStateless(),r.getDescription(),r));
                i=0;
                for(var r:l.getEgressSecurityRules())rules.add(rule("e"+i++,"EGRESS",r.getProtocol(),r.getDestination(),(r.getDestinationType()==null?"CIDR_BLOCK":r.getDestinationType().getValue()),r.getTcpOptions(),r.getUdpOptions(),r.getIcmpOptions(),r.getIsStateless(),r.getDescription(),r));
                return new Policy(id,l.getDisplayName(),kind,l.getVcnId(),response.getEtag(),rules);
            }
            if(!"nsg".equals(kind))throw bad("Invalid policy kind");
            var group=api.getNetworkSecurityGroup(GetNetworkSecurityGroupRequest.builder().networkSecurityGroupId(id).build()).getNetworkSecurityGroup();
            for(var r:nsgRules(api,id)){
                boolean in="INGRESS".equals(r.getDirection().getValue());
                rules.add(rule(r.getId(),r.getDirection().getValue(),r.getProtocol(),in?r.getSource():r.getDestination(),
                        in?(r.getSourceType()==null?"CIDR_BLOCK":r.getSourceType().getValue()):(r.getDestinationType()==null?"CIDR_BLOCK":r.getDestinationType().getValue()),r.getTcpOptions(),r.getUdpOptions(),r.getIcmpOptions(),r.getIsStateless(),r.getDescription(),r));
            }
            return new Policy(id,group.getDisplayName(),kind,group.getVcnId(),null,rules);
        }
    }
    private static void validateRange(Integer min,Integer max){
        if((min==null)!=(max==null)||min!=null&&(min<1||max>65535||min>max))throw bad("Invalid port range");
    }
    private void validate(Mutation m,String kind){
        if(m==null||m.action()==null||!Set.of("add","update","delete").contains(m.action()))throw bad("Invalid action");
        if(!"add".equals(m.action())&&(m.ruleId()==null||m.version()==null))throw bad("Rule version required");
        if("delete".equals(m.action()))return;
        if(m.direction()==null||!Set.of("INGRESS","EGRESS").contains(m.direction())||m.protocol()==null||
            !m.protocol().matches("all|[0-9]{1,3}")||(!"all".equals(m.protocol())&&Integer.parseInt(m.protocol())>255)||
            m.peerType()==null||!Set.of("CIDR_BLOCK","SERVICE_CIDR_BLOCK","NETWORK_SECURITY_GROUP").contains(m.peerType())||
            m.peer()==null||m.peer().length()>512||m.description()!=null&&m.description().length()>255)throw bad("Invalid security rule");
        if("CIDR_BLOCK".equals(m.peerType())){
            try{
                var parts=m.peer().split("/",-1);
                if(parts.length!=2||!parts[0].matches("[0-9a-fA-F:.]+")||!parts[1].matches("[0-9]{1,3}"))throw new IllegalArgumentException();
                if(!parts[0].contains(":")&& !parts[0].matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}"))throw new IllegalArgumentException();
                int bits=InetAddress.getByName(parts[0]).getAddress().length*8;
                if(Integer.parseInt(parts[1])>bits)throw new IllegalArgumentException();
            }catch(Exception e){throw bad("Enter a valid IPv4 or IPv6 CIDR");}
        }else if("NETWORK_SECURITY_GROUP".equals(m.peerType())){
            if(!"nsg".equals(kind)||!m.peer().startsWith("ocid1.networksecuritygroup."))throw bad("NSG peer requires an NSG policy");
        }else if(!m.peer().matches("[a-zA-Z0-9_.-]{1,255}"))throw bad("Invalid service CIDR label");
        validateRange(m.min(),m.max());validateRange(m.sourceMin(),m.sourceMax());
        if(!Set.of("6","17").contains(m.protocol())&&(m.min()!=null||m.sourceMin()!=null))throw bad("Ports are supported only for TCP and UDP");
        if(m.icmpCode()!=null&&m.icmpType()==null||m.icmpType()!=null&&(m.icmpType()<0||m.icmpType()>255)||
                m.icmpCode()!=null&&(m.icmpCode()<0||m.icmpCode()>255)||m.icmpType()!=null&&!Set.of("1","58").contains(m.protocol()))throw bad("Invalid ICMP options");
    }
    private PortRange range(Integer min,Integer max){return min==null?null:PortRange.builder().min(min).max(max).build();}
    private TcpOptions tcp(Mutation m){return "6".equals(m.protocol())&&(m.min()!=null||m.sourceMin()!=null)?TcpOptions.builder().sourcePortRange(range(m.sourceMin(),m.sourceMax())).destinationPortRange(range(m.min(),m.max())).build():null;}
    private UdpOptions udp(Mutation m){return "17".equals(m.protocol())&&(m.min()!=null||m.sourceMin()!=null)?UdpOptions.builder().sourcePortRange(range(m.sourceMin(),m.sourceMax())).destinationPortRange(range(m.min(),m.max())).build():null;}
    private IcmpOptions icmp(Mutation m){return m.icmpType()==null?null:IcmpOptions.builder().type(m.icmpType()).code(m.icmpCode()).build();}
    public void mutate(String tenancy,String region,String kind,String id,Mutation m){
        if(!Set.of("list","nsg").contains(kind))throw bad("Invalid policy kind");
        validate(m,kind);
        try(var api=api(tenancy,region)){
            boolean add="add".equals(m.action()),delete="delete".equals(m.action());
            if("list".equals(kind)){
                var previous=api.getSecurityList(GetSecurityListRequest.builder().securityListId(id).build());
                if(m.version()==null||!m.version().equals(previous.getEtag()))throw conflict();
                var ingress=new ArrayList<>(previous.getSecurityList().getIngressSecurityRules());
                var egress=new ArrayList<>(previous.getSecurityList().getEgressSecurityRules());
                if(!add){
                    if(!m.ruleId().matches("[ie][0-9]{1,6}"))throw bad("Invalid rule index");
                    int index=Integer.parseInt(m.ruleId().substring(1));
                    if(m.ruleId().startsWith("i")){if(index>=ingress.size())throw conflict();ingress.remove(index);}
                    else{if(index>=egress.size())throw conflict();egress.remove(index);}
                }
                if(!delete){
                    if("INGRESS".equals(m.direction()))ingress.add(IngressSecurityRule.builder().source(m.peer()).sourceType(IngressSecurityRule.SourceType.create(m.peerType())).protocol(m.protocol())
                            .tcpOptions(tcp(m)).udpOptions(udp(m)).icmpOptions(icmp(m)).isStateless(m.stateless()).description(m.description()).build());
                    else egress.add(EgressSecurityRule.builder().destination(m.peer()).destinationType(EgressSecurityRule.DestinationType.create(m.peerType())).protocol(m.protocol())
                            .tcpOptions(tcp(m)).udpOptions(udp(m)).icmpOptions(icmp(m)).isStateless(m.stateless()).description(m.description()).build());
                }
                api.updateSecurityList(UpdateSecurityListRequest.builder().securityListId(id).ifMatch(previous.getEtag())
                        .updateSecurityListDetails(UpdateSecurityListDetails.builder().ingressSecurityRules(ingress).egressSecurityRules(egress).build()).build());
                return;
            }
            if(!add){
                var r=nsgRules(api,id).stream().filter(x->x.getId().equals(m.ruleId())).findFirst().orElseThrow(OracleSecurityService::conflict);
                if(!version(r).equals(m.version()))throw conflict();
                if(!delete&&!r.getDirection().getValue().equals(m.direction()))throw bad("To change NSG direction, add a new rule and remove the old one");
            }
            if(delete){
                api.removeNetworkSecurityGroupSecurityRules(RemoveNetworkSecurityGroupSecurityRulesRequest.builder().networkSecurityGroupId(id)
                        .removeNetworkSecurityGroupSecurityRulesDetails(RemoveNetworkSecurityGroupSecurityRulesDetails.builder().securityRuleIds(List.of(m.ruleId())).build()).build());
                return;
            }
            boolean in="INGRESS".equals(m.direction());
            if(add){
                var builder=AddSecurityRuleDetails.builder().direction(AddSecurityRuleDetails.Direction.create(m.direction())).protocol(m.protocol()).description(m.description())
                        .isStateless(m.stateless()).tcpOptions(tcp(m)).udpOptions(udp(m)).icmpOptions(icmp(m));
                if(in)builder.source(m.peer()).sourceType(AddSecurityRuleDetails.SourceType.create(m.peerType()));
                else builder.destination(m.peer()).destinationType(AddSecurityRuleDetails.DestinationType.create(m.peerType()));
                api.addNetworkSecurityGroupSecurityRules(AddNetworkSecurityGroupSecurityRulesRequest.builder().networkSecurityGroupId(id)
                        .addNetworkSecurityGroupSecurityRulesDetails(AddNetworkSecurityGroupSecurityRulesDetails.builder().securityRules(List.of(builder.build())).build()).build());
            }else{
                var builder=UpdateSecurityRuleDetails.builder().id(m.ruleId()).direction(UpdateSecurityRuleDetails.Direction.create(m.direction())).protocol(m.protocol()).description(m.description())
                        .isStateless(m.stateless()).tcpOptions(tcp(m)).udpOptions(udp(m)).icmpOptions(icmp(m));
                if(in)builder.source(m.peer()).sourceType(UpdateSecurityRuleDetails.SourceType.create(m.peerType()));
                else builder.destination(m.peer()).destinationType(UpdateSecurityRuleDetails.DestinationType.create(m.peerType()));
                api.updateNetworkSecurityGroupSecurityRules(UpdateNetworkSecurityGroupSecurityRulesRequest.builder().networkSecurityGroupId(id)
                        .updateNetworkSecurityGroupSecurityRulesDetails(UpdateNetworkSecurityGroupSecurityRulesDetails.builder().securityRules(List.of(builder.build())).build()).build());
            }
        }
    }
}
