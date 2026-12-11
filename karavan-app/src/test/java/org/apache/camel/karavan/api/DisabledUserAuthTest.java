/*
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
package org.apache.camel.karavan.api;

import io.quarkus.security.identity.SecurityIdentity;
import io.vertx.core.http.Cookie;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.ext.web.RoutingContext;
import org.apache.camel.karavan.cache.AccessSession;
import org.apache.camel.karavan.cache.AccessUser;
import org.apache.camel.karavan.cache.KaravanCache;
import org.apache.camel.karavan.cache.ProjectFolder;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.NullSource;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.apache.camel.karavan.service.AuthService.ROLE_DEVELOPER;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class DisabledUserAuthTest {

    private static final String SESSION_ID = "session-1";

    private final Map<String, AccessUser> users = new HashMap<>();
    private final Map<String, AccessSession> sessions = new HashMap<>();
    private final Set<String> deletedSessions = new HashSet<>();

    private final KaravanCache cache = new KaravanCache() {
        @Override
        public AccessUser getUser(String username) {
            return users.get(username);
        }

        @Override
        public AccessSession getAccessSession(String sessionId) {
            return sessions.get(sessionId);
        }

        @Override
        public void deleteAccessSession(String sessionId) {
            sessions.remove(sessionId);
            deletedSessions.add(sessionId);
        }

        @Override
        public ProjectFolder getProject(String projectId) {
            return null;
        }
    };

    private void user(String username, AccessUser.UserStatus status) {
        users.put(username, new AccessUser(username, "First", "Last", username + "@example.com", status, List.of(ROLE_DEVELOPER)));
    }

    private SecurityIdentity sessionIdentity() {
        var mechanism = new CookieSessionAuthMechanism();
        mechanism.authStrategy = "session";
        mechanism.karavanCache = cache;
        return mechanism.authenticate(context(Map.of(), Cookie.cookie("sessionId", SESSION_ID)), null).await().indefinitely();
    }

    private static RoutingContext context(Map<String, String> headers, Cookie cookie) {
        var request = (HttpServerRequest) Proxy.newProxyInstance(DisabledUserAuthTest.class.getClassLoader(),
                new Class<?>[]{HttpServerRequest.class}, (proxy, method, args) -> switch (method.getName()) {
                    case "getHeader" -> headers.get((String) args[0]);
                    case "getCookie" -> cookie;
                    default -> throw new UnsupportedOperationException(method.getName());
                });
        return (RoutingContext) Proxy.newProxyInstance(DisabledUserAuthTest.class.getClassLoader(),
                new Class<?>[]{RoutingContext.class}, (proxy, method, args) -> {
                    if (method.getName().equals("request")) return request;
                    throw new UnsupportedOperationException(method.getName());
                });
    }

    private void session(String username) {
        sessions.put(SESSION_ID, new AccessSession(SESSION_ID, username, "csrf", System.currentTimeMillis(), Instant.now().plus(1, ChronoUnit.HOURS)));
    }

    @ParameterizedTest
    @NullSource
    @EnumSource(value = AccessUser.UserStatus.class, names = "ACTIVE")
    void sessionOfActiveUserAuthenticates(AccessUser.UserStatus status) {
        user("alice", status);
        session("alice");
        var identity = sessionIdentity();
        assertFalse(identity.isAnonymous());
        assertEquals("alice", identity.getPrincipal().getName());
        assertTrue(identity.hasRole(ROLE_DEVELOPER));
    }

    @ParameterizedTest
    @EnumSource(value = AccessUser.UserStatus.class, names = {"INACTIVE", "DELETED"})
    void sessionOfDisabledUserIsAnonymousAndDropped(AccessUser.UserStatus status) {
        user("alice", status);
        session("alice");
        assertTrue(sessionIdentity().isAnonymous());
        assertTrue(deletedSessions.contains(SESSION_ID));
    }
}
