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

import React, {useState} from 'react';
import {Button,} from '@patternfly/react-core';

import '@designer/karavan.css';
import {useFilesStore, useProjectStore} from "@stores/ProjectStore";
import {KUBERNETES_YAML} from "@models/ProjectModels";
import {ProcessAutomationIcon, TrashIcon, UploadIcon} from "@patternfly/react-icons";
import {KaravanApi} from "@api/KaravanApi";
import {EventBus} from "@designer/utils/EventBus";
import {ModalConfirmation} from "@shared/ui/ModalConfirmation";
import {useDeploymentStatusesStore} from "@stores/DeploymentStatusesStore";

interface Props {
    env: string,
}

export function DeploymentButtons (props: Props) {

    const project = useProjectStore(s => s.project);
    const deployments = useDeploymentStatusesStore((s) => s.deployments);
    const files = useFilesStore((s) => s.files);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState<boolean>(false);
    const [showDeployConfirmation, setShowDeployConfirmation] = useState<boolean>(false);
    const [showRolloutConfirmation, setShowRolloutConfirmation] = useState<boolean>(false);

    function deleteDeployment() {
        if (project.projectId) {
            KaravanApi.deleteDeployment(props.env, project.projectId, (res: any) => {
                if (res.status === 200) {
                    EventBus.sendAlert("Deployment deleted", "Deployment deleted: " + project.projectId, 'info');
                }
            });
        }
    }

    function rolloutDeployment () {
        KaravanApi.rolloutDeployment(project.projectId, props.env, res => {
            if (res.status === 200) {
                EventBus.sendAlert("Rolled out", "Rolled out: " + project.projectId, 'info');
            }
        });
    }

    function startDeployment(){
        KaravanApi.startDeployment(project.projectId, props.env, res => {
            if (res.status === 200) {
                EventBus.sendAlert("Started", "Deployment started for " + project.projectId, 'info');
            } else {
                EventBus.sendAlert("Error", res.data, 'danger');
            }
        });
    }


    function rolloutButton() {
        return (
            <Button  variant="secondary"
                    className="project-button dev-action-button"
                    icon={<ProcessAutomationIcon/>}
                    onClick={e => {
                        setShowRolloutConfirmation(true);
                    }}>
                Rollout
            </Button>)
    }

    function deployButton() {
        return (
            <Button variant="primary"
                    className="project-button dev-action-button"
                    icon={<UploadIcon/>}
                    onClick={e => {
                        setShowDeployConfirmation(true);
                    }}>
                Deploy
            </Button>
        )
    }
    function deleteButton() {
        return (
            <Button  variant="control"
                    isDanger
                    className="project-button dev-action-button"
                    icon={<TrashIcon/>}
                    onClick={e => {
                        setShowDeleteConfirmation(true);
                    }}>
                Delete
            </Button>
        )
    }

    const deploymentStatus = deployments.find(d => d.projectId === project?.projectId);
    const hasManifest = files.some(f => f.projectId === project?.projectId && f.name === KUBERNETES_YAML);

    return (
        <div style={{flex: '2', display: 'flex', flexDirection: 'row', justifyContent: 'end', alignItems: 'center', gap: '6px'}}>
            {deploymentStatus !== undefined && <div>{rolloutButton()}</div>}
            {deploymentStatus === undefined && hasManifest && <div>{deployButton()}</div>}
            {deploymentStatus !== undefined && <div>{deleteButton()}</div>}
            {showDeleteConfirmation &&
                <ModalConfirmation
                    isOpen={showDeleteConfirmation}
                    message={"Delete deployment " + project.projectId + "?"}
                    btnConfirm='Delete'
                    btnConfirmVariant='danger'
                    onConfirm={() => {
                        if (project.projectId) {
                            deleteDeployment();
                            setShowDeleteConfirmation(false);
                        }
                    }}
                    onCancel={() => setShowDeleteConfirmation(false)}
                />
            }
            {showRolloutConfirmation &&
                <ModalConfirmation
                    isOpen={showRolloutConfirmation}
                    message={"Rollout deployment " + project.projectId + "?"}
                    btnConfirm='Rollout'
                    btnConfirmVariant='primary'
                    onConfirm={() => {
                        if (project.projectId) {
                            rolloutDeployment();
                            setShowRolloutConfirmation(false);
                        }
                    }}
                    onCancel={() => setShowRolloutConfirmation(false)}
                />
            }
            {showDeployConfirmation &&
                <ModalConfirmation
                    isOpen={showDeployConfirmation}
                    message={"Deploy " + project.projectId + "?"}
                    btnConfirm='Deploy'
                    btnConfirmVariant='primary'
                    onConfirm={() => {
                        if (project.projectId) {
                            startDeployment();
                            setShowDeployConfirmation(false);
                        }
                    }}
                    onCancel={() => setShowDeployConfirmation(false)}
                />
            }
        </div>
    )
}
