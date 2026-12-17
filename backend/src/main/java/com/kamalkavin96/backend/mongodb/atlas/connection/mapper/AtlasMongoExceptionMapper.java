package com.kamalkavin96.backend.mongodb.atlas.connection.mapper;

import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import com.mongodb.MongoCommandException;
import com.mongodb.MongoSecurityException;
import com.mongodb.MongoSocketException;
import com.mongodb.MongoTimeoutException;
import com.mongodb.MongoExecutionTimeoutException;
import com.mongodb.MongoSocketReadTimeoutException;

import org.springframework.stereotype.Component;

import javax.net.ssl.SSLException;

import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;

@Component
public class AtlasMongoExceptionMapper {

    public Failure map(Throwable exception) {

        // Authentication failure

        if (containsCause(exception, MongoSecurityException.class)
                || hasMongoErrorCode(exception, 18)) {

            return new Failure(

                    AtlasConnectionStatus.AUTHENTICATION_FAILED,

                    "MongoDB authentication failed. Verify the credentials and authentication database.");
        }

        // TLS failure

        if (containsCause(exception, SSLException.class)) {

            return new Failure(

                    AtlasConnectionStatus.NETWORK_ERROR,

                    "MongoDB TLS negotiation failed. Verify the server certificate and TLS configuration.");
        }

        // Timeout

        if (containsCause(exception, MongoTimeoutException.class)
                || containsCause(exception, MongoExecutionTimeoutException.class)
                || containsCause(exception, MongoSocketReadTimeoutException.class)
                || containsCause(exception, SocketTimeoutException.class)) {

            return new Failure(

                    AtlasConnectionStatus.CONNECTION_TIMEOUT,

                    "MongoDB connection or operation timed out.");
        }

        // DNS failure

        if (containsCause(exception, UnknownHostException.class)) {

            return new Failure(

                    AtlasConnectionStatus.NETWORK_ERROR,

                    "Unable to resolve the MongoDB hostname.");
        }

        // Network failure

        if (containsCause(exception, MongoSocketException.class)
                || containsCause(exception, ConnectException.class)) {

            return new Failure(

                    AtlasConnectionStatus.NETWORK_ERROR,

                    "Unable to reach the MongoDB server.");
        }

        // Authorization failure

        if (hasMongoErrorCode(exception, 13)) {

            return new Failure(

                    AtlasConnectionStatus.FAILED,

                    "The MongoDB user does not have permission to execute the requested operation.");
        }

        // Invalid configuration

        if (containsCause(exception, AtlasValidationException.class)) {

            return new Failure(

                    AtlasConnectionStatus.FAILED,

                    "The connection configuration is invalid or the destination is not permitted.");
        }

        // Unknown failure

        return new Failure(

                AtlasConnectionStatus.FAILED,

                "MongoDB connection test failed. Verify the connection configuration.");
    }

    private boolean containsCause(

            Throwable exception,

            Class<? extends Throwable> type) {

        Throwable current = exception;

        int depth = 0;

        while (current != null && depth++ < 20) {

            if (type.isInstance(current)) {

                return true;
            }

            current = current.getCause();
        }

        return false;
    }

    private boolean hasMongoErrorCode(

            Throwable exception,

            int errorCode) {

        Throwable current = exception;

        int depth = 0;

        while (current != null && depth++ < 20) {

            if (current instanceof MongoCommandException commandException

                    && commandException.getErrorCode() == errorCode) {

                return true;
            }

            current = current.getCause();
        }

        return false;
    }

    public record Failure(

            AtlasConnectionStatus status,

            String message

    ) {
    }
}