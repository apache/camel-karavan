<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/karavan-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="images/karavan-logo-light.svg">
    <img src="images/karavan-logo-light.svg" alt="Apache Camel Karavan" height="90" />
  </picture>
</p>

<h3 align="center">Low-code integration platform for Apache Camel</h3>

<p align="center">
  <a href="https://github.com/apache/camel-karavan/releases"><img src="https://img.shields.io/github/v/release/apache/camel-karavan?style=flat-square&color=orange&label=release" alt="Release" /></a>
  <a href="LICENSE.txt"><img src="https://img.shields.io/github/license/apache/camel-karavan?style=flat-square&color=orange" alt="License" /></a>
  <a href="https://marketplace.visualstudio.com/items?itemName=camel-karavan.karavan"><img src="https://img.shields.io/visual-studio-marketplace/i/camel-karavan.karavan?style=flat-square&color=orange&label=VS%20Code%20installs" alt="VS Code installs" /></a>
  <a href="https://github.com/apache/camel-karavan/discussions"><img src="https://img.shields.io/github/discussions/apache/camel-karavan?style=flat-square&color=orange" alt="Discussions" /></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#documentation">Docs</a> ·
  <a href="#local">VS Code</a> ·
  <a href="#feedback">Community</a>
</p>

**Apache Camel Karavan** is a **Low-Code Data Integration Platform**.
It simplifies the Apache Camel experience by visually designing and rapidly deploying integration microservices.

* The full power of Apache Camel through a visual tool
* From low-code use cases to pro-code projects
* Powered by 15+ years of Community Intelligence

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/karavan-hero-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="images/karavan-hero.png">
    <img src="images/karavan-hero.png" alt="Apache Camel Karavan" />
  </picture>
</p>

## Quick start

Run Karavan with Postgres and a local image registry on Docker (Docker Engine 24+):

```bash
curl -LO https://raw.githubusercontent.com/apache/camel-karavan/main/docs/install/karavan-docker/docker-compose.yaml
# set KARAVAN_* in docker-compose.yaml
docker compose up
```

Open http://localhost:8080 and sign in as `admin`. Kubernetes and more options: [Documentation](#documentation).

## Features

### Designer

* Enterprise Integration Patterns
* 300+ Integration Components 
* REST API designer with OpenAPI to REST DSL generator
* YAML for Integration and Java custom code

#### Topology view
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/topology-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="images/topology.png">
    <img src="images/topology.png" alt="Topology" width="70%" />
  </picture>
</p>

#### Route designer
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/designer-routes-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="images/designer-routes.png">
    <img src="images/designer-routes.png" alt="Routes" width="70%" />
  </picture>
</p>

#### REST API designer
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/designer-rest-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="images/designer-rest.png">
    <img src="images/designer-rest.png" alt="REST" width="70%" />
  </picture>
</p>

### Deployer
* Simple shell scripts for build and deploy
* Predefined customizable scripts for different platforms

### Developer Dashboard
* Hot Reload
* View live logs during development
* Tracing Exchange Data 

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/karavan-dashboard-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="images/karavan-dashboard.png">
    <img src="images/karavan-dashboard.png" alt="Developer Dashboard" width="70%" />
  </picture>
</p>

## Architecture

Apache Camel Karavan components:

1. **Karavan app** acts as the central interface for the platform, allowing users to manage and orchestrate their integration projects.
2. **Build Container** started by the Karavan app to run integrations in developer mode (dev-mode), package and deploy integrations.
3. **Integration microservices** delivered by the platform.
4. **Git repository** stores all essential project files, including integration YAML configurations, application.properties, container configurations, deployment resources, and templates. It is considered the source of truth for the applications.
5. An **Image Registry** is used by the Apache Camel Karavan to store container images that are generated during the build process.

```mermaid
flowchart LR
    ui[Karavan UI] --> app[Karavan app]
    subgraph runtime ["Docker | Kubernetes"]
        app --> build[Build container]
        build --> int[[Integration microservices]]
        app --> int
    end
    app --> git[(Git)]
    build --> git
    build --> registry[(Image registry)]
    int --> db[(DB)]
    int --> s1[System 1]
    int --> s2([System 2])

    classDef karavan fill:#e07f33,stroke:#e07f33,color:#fff
    classDef store fill:none,stroke:#e07f33,color:#e07f33
    class ui,app,build,int karavan
    classDef ext fill:none,stroke:#999
    class git,registry store
    class db,s1,s2 ext
    style runtime fill:none,stroke:#999,stroke-dasharray:4 4
```


## Local
Karavan provides a VS Code extension for local development
* Design, code and run integrations on your laptop or PC 
* Deploy to Kubernetes or OpenShift
* Download from [Marketplace](https://marketplace.visualstudio.com/items?itemName=camel-karavan.karavan) or [Open VSX Registry](https://open-vsx.org/extension/camel-karavan/karavan)

## Documentation

### How to install on
* [Docker](docs/WEB_DOCKER.md)
* [Kubernetes](docs/WEB_KUBERNETES.md)
* [OpenShift](docs/WEB_OPENSHIFT.md)

### Developer guide
* [How to build](docs/DEV.md)


### Feedback
If you haven't done so yet, please be sure to download Karavan and give it a try. We're excited to receive your feedback and learn about your experiences!

* [Ask questions](https://github.com/apache/camel-karavan/discussions)
* [Open Issues](https://github.com/apache/camel-karavan/issues)

