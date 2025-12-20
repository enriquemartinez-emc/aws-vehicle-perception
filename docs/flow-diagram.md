```mermaid
flowchart TD
    subgraph Vehicle [🚗 Vehicle / Edge Device]
        A[📷 Camera] -->|captures| B[🖼️ Capture Image]
        B -->|decision| C{Periodic Upload?}
        C -->|Yes, upload| D[☁️ Upload to S3<br/>vehicle-raw-images bucket]
        C -->|No, on command| E[🎥 Start Live Video Stream<br/>Chime SDK Client]
        F[🔌 IoT Device SDK] <-->|MQTT Subscribe| G[📡 commands/vehicle-id]
        G -->|command triggers| E
        E -->|send stream| H[📡 Publish Video to Chime Meeting]
    end

    subgraph AWS_Cloud [☁️ AWS Cloud]
        D -->|event| I[⚡ S3 Event Trigger]
        I -->|invoke| J[🖥️ AWS Lambda<br/>Analysis Handler]
        J -->|download| K[⬇️ Download Image<br/>S3 SDK]
        K -->|process| L[🤖 Analyze with Rekognition]
        L -->|store| M[💾 Save Results<br/>DynamoDB Table]
        M -->|evaluate| N{🚨 High-Risk Detection?}
        N -->|Yes, alert| O[📢 Publish Command<br/>IoT Data Plane]
        O -->|send to device| G

        subgraph Dashboard [📊 Monitoring Dashboard Web App]
            P[💻 React + TypeScript App] -->|request| Q[🌐 Call REST API<br/>API Gateway]
            Q -->|invoke| R[🖥️ Query Lambda<br/>Read from DynamoDB]
            R -->|return| S[📄 Return Perception Results]
            S -->|display| P
            P -->|join meeting| T[🎤 Join Chime Meeting<br/>Chime SDK JS]
            T <-->|video sync| H
        end
    end

    %% Legend box positioned bottom-right
    subgraph Legend [Legend]
    direction LR
        L1[🟢 Normal data flow] --> L1a[Example]
        L2[🔴 Alerts / High-risk] --> L2a[Example]
        L3[🔵 Video streaming] --> L3a[Example]
    end

    %% Dummy node to push legend bottom-right
    AWS_Cloud --> Legend

    %% Arrow color coding
    linkStyle 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16 stroke:green,stroke-width:2px
    linkStyle 17,18 stroke:red,stroke-width:2px
    linkStyle 19,20 stroke:blue,stroke-width:2px

    %% Legend arrow colors
    linkStyle 21 stroke:green,stroke-width:2px
    linkStyle 22 stroke:red,stroke-width:2px
    linkStyle 23 stroke:blue,stroke-width:2px

    style Vehicle fill:#e3f2fd,stroke:#333
    style AWS_Cloud fill:#f0fdf4,stroke:#333
    style Dashboard fill:#fff7ed,stroke:#333
    style Legend fill:#f9fafb,stroke:#333
```
