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
package org.apache.camel.karavan.kubernetes;

import io.fabric8.kubernetes.api.model.PodSpec;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Builder and dev mode pods keep the securityContext of their configuration fragments, on the pod and on the container.
 */
public class KubernetesServiceSecurityContextTest {

    private static final String POD_SPEC = """
            spec:
              securityContext:
                runAsNonRoot: true
                fsGroup: 2000
              containers:
                - env:
                    - name: FOO
                      value: bar
                  volumeMounts:
                    - name: data
                      mountPath: /data
                  securityContext:
                    allowPrivilegeEscalation: false
                    capabilities:
                      drop: [ALL]
            """;

    private final KubernetesService service = new KubernetesService() {
        {
            devmodeImage = "devmode";
            devmodeImagePullPolicy = Optional.empty();
            devmodePVC = Optional.empty();
            privateKeyPath = Optional.empty();
        }

        @Override
        public String getNamespace() {
            return "karavan";
        }
    };

    private PodSpec builderPodSpec(String fragment) {
        return service.getBuilderPod("demo-builder", Map.of(), fragment, false, Map.of()).getSpec();
    }

    private PodSpec devModePodSpec(String fragment) {
        return service.getDevModePod("demo", false, false, Map.of(), null, fragment, Map.of()).getSpec();
    }

    private static String deployment(String podSpec) {
        return "spec:\n  template:\n" + podSpec.indent(4);
    }

    private static void assertSecurityContext(PodSpec spec) {
        assertTrue(spec.getSecurityContext().getRunAsNonRoot());
        assertEquals(2000L, spec.getSecurityContext().getFsGroup());
        var container = spec.getContainers().getFirst().getSecurityContext();
        assertFalse(container.getAllowPrivilegeEscalation());
        assertEquals(List.of("ALL"), container.getCapabilities().getDrop());
    }

    @Test
    void builderPodKeepsSecurityContext() {
        assertSecurityContext(builderPodSpec(POD_SPEC));
    }

    @Test
    void devModePodKeepsSecurityContext() {
        PodSpec spec = devModePodSpec(deployment(POD_SPEC));
        assertSecurityContext(spec);
        assertEquals("FOO", spec.getContainers().getFirst().getEnv().getFirst().getName());
        assertEquals("data", spec.getContainers().getFirst().getVolumeMounts().getFirst().getName());
    }

    @Test
    void securityContextIsOptional() {
        for (PodSpec spec : List.of(
                builderPodSpec("spec:\n  containers:\n    - env: []\n"),
                devModePodSpec("spec:\n  template:\n    spec:\n      containers:\n        - env: []\n"),
                devModePodSpec("spec:\n  replicas: 1\n"))) {
            assertNull(spec.getSecurityContext());
            assertNull(spec.getContainers().getFirst().getSecurityContext());
        }
    }
}
