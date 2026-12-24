package com.kamalkavin96.backend.amplify;

import com.kamalkavin96.backend.aws.repository.account.AwsAccountRepository;
import com.kamalkavin96.backend.aws.security.AwsAuthenticationService;
import com.kamalkavin96.backend.hosting.api.HostingProblem;
import com.kamalkavin96.backend.hosting.client.HostingHttp;
import com.kamalkavin96.backend.hosting.inventory.HostingAccount;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.signer.Aws4Signer;
import software.amazon.awssdk.auth.signer.params.Aws4SignerParams;
import software.amazon.awssdk.http.SdkHttpFullRequest;
import software.amazon.awssdk.http.SdkHttpMethod;
import software.amazon.awssdk.regions.Region;
import tools.jackson.databind.JsonNode;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.util.*;

@Component
public class AmplifyClient {
    private final AwsAccountRepository accounts;
    private final AwsAuthenticationService auth;
    private final HostingHttp http;
    public AmplifyClient(AwsAccountRepository accounts,AwsAuthenticationService auth,HostingHttp http){this.accounts=accounts;this.auth=auth;this.http=http;}
    public Session session(HostingAccount account,String region){
        if(region==null||!region.matches("[a-z]{2}(?:-[a-z]+)+-[0-9]+"))throw new HostingProblem(400,"Invalid AWS region.");
        var aws=accounts.findById(account.awsAccountId).orElseThrow(()->new HostingProblem(404,"Linked AWS account no longer exists."));
        return new Session(region,auth.createContext(aws));
    }
    public final class Session implements AutoCloseable {
        private final String region;
        private final AwsAuthenticationService.CredentialContext context;
        Session(String region,AwsAuthenticationService.CredentialContext context){this.region=region;this.context=context;}
        public JsonNode call(String method,String path,Map<String,Object> body){
            URI uri=URI.create("https://amplify."+region+".amazonaws.com"+(region.startsWith("cn-")?".cn":"")+path);
            byte[] bytes=http.body(body);
            var raw=SdkHttpFullRequest.builder().uri(uri).method(SdkHttpMethod.valueOf(method)).putHeader("Accept","application/json");
            if(bytes.length>0)raw.putHeader("Content-Type","application/json").contentStreamProvider(()->new ByteArrayInputStream(bytes));
            var signed=Aws4Signer.create().sign(raw.build(),Aws4SignerParams.builder().awsCredentials(context.provider().resolveCredentials()).signingRegion(Region.of(region)).signingName("amplify").build());
            var outbound=http.request(uri,method,bytes);
            signed.headers().forEach((name,values)->{
                if(!Set.of("host","content-length","accept","content-type","connection").contains(name.toLowerCase(Locale.ROOT)))values.forEach(value->outbound.header(name,value));
            });
            return http.parse(http.send(outbound.build()));
        }
        public List<JsonNode> list(String path,String key,int size){
            ArrayList<JsonNode> result=new ArrayList<>();Set<String> seen=new HashSet<>();String token="";
            for(int page=0;page<1000;page++){
                var response=call("GET",path+HostingHttp.query(Map.of("maxResults",Integer.toString(size),"nextToken",token)),null);
                for(JsonNode item:HostingHttp.array(response,key))result.add(item);
                token=response.path("nextToken").asText("");
                if(token.isBlank())return result;
                if(!seen.add(token))throw new HostingProblem(502,"Amplify pagination repeated a cursor.");
            }
            throw new HostingProblem(502,"Amplify list exceeded the pagination limit.");
        }
        @Override public void close(){context.close();}
    }
}
