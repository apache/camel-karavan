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

import io.vertx.core.http.Cookie;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import org.apache.camel.karavan.cache.AccessSession;
import org.apache.camel.karavan.cache.AccessUser;
import org.apache.camel.karavan.cache.KaravanCache;
import org.apache.camel.karavan.cache.ProjectFile;
import org.apache.camel.karavan.cache.ProjectFolder;
import org.apache.camel.karavan.service.AuthService;
import org.apache.camel.karavan.service.CodeService;
import org.junit.jupiter.api.Test;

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
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Dev mode and builder containers hold a session named after their project. It is no identity on the UI API and
 * reads only its own project's sources (a builder only the build script).
 */
public class ContainerSessionTest {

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
            return new ProjectFolder(projectId, projectId);
        }

        @Override
        public ProjectFile getProjectFile(String projectId, String filename) {
            return new ProjectFile(filename, "code", projectId);
        }
    };

    private InternalResource internalResource() {
        var resource = new InternalResource();
        resource.karavanCache = cache;
        resource.codeService = new CodeService() {
            @Override
            public Map<String, String> getProjectFilesForDevMode(String projectId) {
                return Map.of("route.camel.yaml", "code");
            }
        };
        resource.authService = new AuthService() {
            @Override
            public void invalidateSession(String sessionId) {
                cache.deleteAccessSession(sessionId);
            }
        };
        return resource;
    }

    private void session(String username) {
        sessions.put(SESSION_ID, new AccessSession(SESSION_ID, username, "csrf", System.currentTimeMillis(), Instant.now().plus(1, ChronoUnit.HOURS)));
    }

    @Test
    void projectSessionIsNoIdentityOnTheUi() {
        session("demo");
        var mechanism = new CookieSessionAuthMechanism();
        mechanism.authStrategy = "session";
        mechanism.karavanCache = cache;
        var identity = mechanism.authenticate(DisabledUserAuthTest.context(Map.of(), Cookie.cookie("sessionId", SESSION_ID)), null)
                .await().indefinitely();
        assertTrue(identity.isAnonymous());
        // Kept: the container still needs it for its sources.
        assertFalse(deletedSessions.contains(SESSION_ID));
    }

    @Test
    void projectSessionIsNotExemptFromCsrf() {
        session("demo-builder");
        var filter = new CsrfFilter();
        filter.authStrategy = "session";
        filter.karavanCache = cache;
        var aborted = new Response[1];
        var uriInfo = (UriInfo) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[]{UriInfo.class},
                (proxy, method, args) -> "ui/project");
        var request = (ContainerRequestContext) Proxy.newProxyInstance(getClass().getClassLoader(),
                new Class<?>[]{ContainerRequestContext.class}, (proxy, method, args) -> switch (method.getName()) {
                    case "getUriInfo" -> uriInfo;
                    case "getMethod" -> "POST";
                    case "getCookies" -> Map.of("sessionId", new jakarta.ws.rs.core.Cookie.Builder("sessionId").value(SESSION_ID).build());
                    case "getHeaderString" -> null;
                    case "abortWith" -> {
                        aborted[0] = (Response) args[0];
                        yield null;
                    }
                    default -> throw new UnsupportedOperationException(method.getName());
                });
        filter.filter(request);
        assertNotNull(aborted[0]);
        assertEquals(403, aborted[0].getStatus());
    }

    @Test
    void devModeSessionReadsOwnProjectAndIsThenDropped() {
        session("demo");
        assertEquals(200, internalResource().getProjectFiles("demo", SESSION_ID).getStatus());
        assertTrue(deletedSessions.contains(SESSION_ID));
    }

    @Test
    void devModeSessionCannotReadAnotherProject() {
        session("demo");
        assertEquals(403, internalResource().getProjectFiles("other", SESSION_ID).getStatus());
        assertEquals(403, internalResource().getProjectFile("other", "route.camel.yaml", SESSION_ID).getStatus());
        assertEquals(403, internalResource().getProjectFile("configuration", "build.sh", SESSION_ID).getStatus());
        assertFalse(deletedSessions.contains(SESSION_ID));
    }

    @Test
    void builderSessionReadsOnlyTheBuildScript() {
        session("demo-builder");
        assertEquals(200, internalResource().getProjectFile("configuration", "build.sh", SESSION_ID).getStatus());
        assertEquals(403, internalResource().getProjectFile("configuration", "docker-compose.yaml", SESSION_ID).getStatus());
        assertEquals(403, internalResource().getProjectFiles("demo", SESSION_ID).getStatus());
        assertEquals(403, internalResource().getProjectFiles("demo-builder", SESSION_ID).getStatus());
    }

    @Test
    void userSessionCannotReadSources() {
        users.put("demo", new AccessUser("demo", "First", "Last", "demo@example.com", AccessUser.UserStatus.ACTIVE, List.of(ROLE_DEVELOPER)));
        session("demo");
        assertEquals(403, internalResource().getProjectFiles("demo", SESSION_ID).getStatus());
        // A stray request must not log the user out.
        assertFalse(deletedSessions.contains(SESSION_ID));
    }

    @Test
    void missingOrExpiredSessionIsUnauthorized() {
        assertEquals(401, internalResource().getProjectFiles("demo", null).getStatus());
        assertEquals(401, internalResource().getProjectFiles("demo", "unknown").getStatus());
        sessions.put(SESSION_ID, new AccessSession(SESSION_ID, "demo", "csrf", System.currentTimeMillis(), Instant.now().minusSeconds(1)));
        assertEquals(401, internalResource().getProjectFiles("demo", SESSION_ID).getStatus());
    }

    @Test
    void mayRead() {
        assertTrue(InternalResource.mayRead("demo", "demo", null));
        assertTrue(InternalResource.mayRead("demo", "demo", "route.camel.yaml"));
        assertFalse(InternalResource.mayRead("demo", "other", null));
        assertTrue(InternalResource.mayRead("demo-builder", "configuration", "build.sh"));
        assertFalse(InternalResource.mayRead("demo-builder", "demo", null));
    }
}
