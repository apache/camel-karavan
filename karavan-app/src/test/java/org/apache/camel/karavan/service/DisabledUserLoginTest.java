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
package org.apache.camel.karavan.service;

import io.quarkus.elytron.security.common.BcryptUtil;
import org.apache.camel.karavan.cache.AccessPassword;
import org.apache.camel.karavan.cache.AccessUser;
import org.apache.camel.karavan.cache.KaravanCache;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.NullSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

public class DisabledUserLoginTest {

    private static final String PASSWORD = "secret";
    private static final String HASH = BcryptUtil.bcryptHash(PASSWORD, 4);

    private AuthService service(AccessUser.UserStatus status) {
        var service = new AuthService();
        var user = new AccessUser("alice", "Alice", "Alice", "alice@example.com", status, List.of());
        var pwd = new AccessPassword("alice", HASH);
        service.karavanCache = new KaravanCache() {
            @Override
            public AccessUser getUser(String username) {
                return "alice".equals(username) ? user : null;
            }

            @Override
            public AccessPassword getPassword(String username) {
                return "alice".equals(username) ? pwd : null;
            }

            @Override
            public void savePassword(AccessPassword pass, boolean persist) {
            }
        };
        return service;
    }

    @ParameterizedTest
    @NullSource
    @EnumSource(value = AccessUser.UserStatus.class, names = "ACTIVE")
    void activeUserLogsIn(AccessUser.UserStatus status) {
        assertEquals("alice", service(status).login("alice", PASSWORD).username);
    }

    @ParameterizedTest
    @EnumSource(value = AccessUser.UserStatus.class, names = {"INACTIVE", "DELETED"})
    void disabledUserIsRefusedWithGenericMessage(AccessUser.UserStatus status) {
        var e = assertThrows(RuntimeException.class, () -> service(status).login("alice", PASSWORD));
        assertEquals("Incorrect Username and/or Password!", e.getMessage());
    }
}
