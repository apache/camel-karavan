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
import React, {useEffect} from 'react';
import {shallow} from "zustand/shallow";
import {useFilesStore, useProjectStore} from '@stores/ProjectStore';
import {ProjectService} from '@services/ProjectService';
import {BUILD_IN_PROJECTS, ProjectType} from '@models/ProjectModels';
import {TopologyTab} from './project-topology/TopologyTab';
import {BeanWizard} from './beans/BeanWizard';
import {BuildTab} from './project-build/BuildTab';
import {SourcesTab} from './files/SourcesTab';
import {ContainerLogTab} from "./logs/ContainerLogTab";
import {ProjectContainersContextProvider} from "./ProjectContainersContextProvider";
import {ContainersTab} from "./project-containers/ContainersTab";
import "./ProjectPanel.css"
import {ProjectFunctionHook} from "./ProjectFunctionHook";
import {CreateKameletModal} from "./files/CreateKameletModal";
import {TraceTab} from "./trace/TraceTab";

function ProjectPanel() {

    const [project, tabIndex, setTabIndex] = useProjectStore((s) => [s.project, s.tabIndex, s.setTabIndex], shallow);
    const [setFiles, setSelectedFileNames] = useFilesStore((s) => [s.setFiles, s.setSelectedFileNames], shallow);

    const {refreshSharedData} = ProjectFunctionHook();

    useEffect(() => {
        onRefresh();
    }, [project?.projectId]);

    function onRefresh() {
        if (project?.projectId && project.type === ProjectType.integration) {
            setFiles([]);
            setSelectedFileNames([]);
            ProjectService.refreshProjectData(project.projectId);
            setTabIndex(project.type !== ProjectType.integration ? 'source' : tabIndex);
            refreshSharedData();
        }
    }

    function isBuildIn(): boolean {
        return project?.projectId && BUILD_IN_PROJECTS.includes(project?.projectId);
    }

    const buildIn = isBuildIn();
    const isTopology = tabIndex === 'topology';

    return isTopology
        ? (<div className="project-architecture-page">
                <TopologyTab/>
                <CreateKameletModal/>
                <BeanWizard/>
            </div>
        )
        : (
            <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
                {tabIndex === 'source' && <SourcesTab/>}
                {!buildIn && tabIndex === "build" && <BuildTab/>}
                {!buildIn && tabIndex === 'log' && <ProjectContainersContextProvider><ContainerLogTab/></ProjectContainersContextProvider>}
                {!buildIn && tabIndex === 'trace' && <TraceTab/>}
                {!buildIn && tabIndex === 'containers' && <ProjectContainersContextProvider><ContainersTab/></ProjectContainersContextProvider>}
            </div>
        )
}

export default ProjectPanel

