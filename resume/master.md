<!--
MASTER RESUME — single source of truth. Never exported directly.
Rules:
- Every fact (title, employer, dates, metrics, tools) is edited HERE first, then copied into variants.
- Variants may OMIT roles or bullets. Variants may NEVER alter titles, employers, or metrics. Dates are unaltered EXCEPT Jounce, which variants show as Jul 2021 – Jul 2022 (absorbing Pillar's dates) by user decision, Oct 2026.
- Summaries live in variants only. Tenure claim "10+ years" is the user's decision (Oct 2026); IT roles here start May 2019.
- Variants: it-support-tech, service-desk, systems-infra, devops-cloud (see CLAUDE.md).
- Master-only (omitted from all variants by user decision, Oct 2026): Two Sigma, PSM Partners, Pillar Biosciences, IT Management Playbook project.
Last updated: 2026-11-27
-->

<!--
Verification flags (interim revision, 2026-11-24 — career interviews pending):
- Enterprise-credential/federated auth for Apple devices: worked toward; NOT verified fully deployed. Do not claim independent Entra federation or tenant-wide identity architecture.
- M365 administration depth (Ventus, Peak): under evaluation; do not expand beyond existing claims.
- 100% ABM/Intune metric applies ONLY to Verizon-issued US corporate iPhones; 45–50 is the target, not a verified final count.
- Jira SM: standard workflows/settings only; no custom workflows, automation rules, integrations, or reporting dashboards.
- Ross tracker: AI-assisted, scoped to own queue; no enterprise adoption, management approval, security audit, or measured savings.
- Ross credential-handling concern + proposed alternatives: interview-prep material only; excluded from résumé bullets (not a completed security accomplishment).
-->

# Roosevelt Segura

Brooklyn, NY | 11210 | 978-397-2353 | Roosevelt.bseg@gmail.com | [chinola.app](https://www.chinola.app) | [GitHub](https://github.com/r8s11) | [LinkedIn](https://www.linkedin.com/in/rooseveltbsegura)

Open to on-site (NYC), hybrid, or remote

---

## Certifications

- **AWS Certified Cloud Practitioner** — Amazon Web Services (Dec 2023)
- **Microsoft Certified: Azure Fundamentals (AZ-900)** — Microsoft (May 2021)

---

## Technical Skills (superset — variants pick and reorder rows)

| Category | Technologies |
| --- | --- |
| **Endpoint Deployment & Lifecycle** | Windows Autopilot, Windows imaging, Intune enrollment, PC refresh, asset inventory, IMAC, hardware staging and QC, Communication, Windows, Intune, helpdesk, Microsoft Office 365, Microsoft 365/O365 |
| **Microsoft 365 & Identity** | M365 Admin Center, Entra ID (Azure AD), Intune MDM, Conditional Access, Exchange Online, Teams, SharePoint, OneDrive |
| **Apple / macOS Administration** | Apple Business Manager (ABM), Intune MDM for macOS/iOS, automated device enrollment (ADE), configuration profiles |
| **IT Service Management** | Zendesk, ServiceNow, Jira Service Management, ConnectWise Manage, customer service, IT Support; ITIL-aligned incident, problem, and change workflows; currently building: access management |
| **Infrastructure** | Active Directory, Group Policy, DNS, DHCP, Windows Server, VMware (basic), SQL Server (basic admin), networking concepts |
| **Networking & Security** | Cisco Meraki, FortiGate, VPN, TCP/IP, CyberArk SSO, Okta, SAML, Cortex XDR, Sophos, Microsoft Defender |
| **Cloud** | AWS (EC2, S3, IAM, VPC), Microsoft Azure, Box, OneDrive, MFA, Entra ID |
| **Scripting & Dev Tools** | JavaScript, Node.js, HTML/CSS, Git, Bash; currently building: Python, Docker, GitHub Actions, Terraform, Kubernetes |
| **AI Tools & Automation** | Claude Code, OpenAI Codex, OpenCode, ChatGPT, Claude; Anthropic, OpenAI, and OpenRouter APIs; AI agents with tool allowlists and human review of AI output; currently building: Pydantic AI |
| **Devices** | Windows and macOS laptops and desktops, iOS/Android mobile devices, printers, scanners, conference-room A/V |
| **Operating Systems** | Windows 10/11, Windows Server, macOS, Linux |
| **Remote Collaboration** | Zoom, Microsoft Teams, Slack, Confluence, ScreenConnect / ConnectWise Control, Bomgar, Intune remote actions |
| **Languages** | English (native), Spanish (native — bilingual) |

---

## Professional Experience

### IT Support Technician

**Asset Inventories — Client: NY Ross Buying Office** — New York, NY | Jun 2026 – Oct 2026

- **Helped refresh approximately 100 Windows endpoints** at the NY Ross Buying Office on a contract endpoint-refresh assignment. Executed existing Windows Autopilot and traditional imaging processes, verified Intune enrollment and device-user assignments, prepared devices and applications, and coordinated deployment appointments and handoffs. Developed deployment checklists and maintained deployment notes to improve configuration verification and accountability.
- **Designed and developed an AI-assisted JavaScript endpoint deployment tracker for my assigned refresh queue**, supplementing the existing Excel-based process where contractor scope left me without ServiceNow access to create and assign deployment tickets. Supported barcode device inventory, CSV and employee-list imports, asset tag generation, user-device associations, imaging and application/profile preparation tracking, QC checklists, technician notes, and deployment progress through employee handoff; added CSV export and printable status reports. Scoped to my own queue — no enterprise-wide adoption.
- Maintained asset records for serial numbers, assigned users, locations, and device status throughout the refresh.
- Introduced an IT support kiosk display to improve the visibility of on-site technical support.

### Desktop Support Engineer _(master only — omitted from variants)_

**Two Sigma** — New York, NY | Feb 2026 – Apr 2026

- Provided white-glove, customer-facing technical support to 1,700+ end users at all levels including C-suite, handling walk-up requests, floor walks, and VIP assistance
- Delivered on-site hardware deployment and IMAC support, from automated PC builds and new-hire desk setups to workstation relocations and trader floor support
- Maintained SLA-driven Jira ticket queues with detailed documentation, performing diagnostic troubleshooting and network connectivity testing
- Managed IT asset inventory across local and global locations, coordinating equipment staging, storage room audits, and deployment prep with Workplace Services and Technology Operations Engineering

### IT Service Delivery Specialist

**Peak Scientific** — Westford, MA (Remote) | Apr 2024 – Feb 2026

- **Centralized Apple Business Manager administration across fragmented regional environments.** Worked with regional stakeholders in the US, UK, Australia, and South Africa to obtain administrative access, review account information, and identify existing device enrollments; worked directly with Apple to establish a central ABM account. Preserved the existing UK ABM environment because legacy devices were associated with it.
- **Integrated Apple Business Manager with the organization's Microsoft Intune tenant** for zero-touch Mac and iOS provisioning — configured the required certificates and integration connections, and collaborated with engineering teams to obtain the Azure AD permissions needed for the integration.
- Assigned Verizon-issued corporate devices to Apple Business Manager through Verizon's business portal; created automated iPhone enrollment profiles and self-service/web-based enrollment options in Intune; tested iPhone enrollment, device assignments, and application deployment.
- Acquired managed applications through Apple Business Manager, validated their availability within Intune, configured group-based application assignments, and monitored application deployment results.
- **Achieved 100% Apple Business Manager registration and Microsoft Intune enrollment for Verizon-issued US corporate iPhones** by the end of employment; the original rollout targeted approximately 45–50 devices. Accommodated employees using company-provided Verizon eSIM lines on personal devices, maintaining Intune visibility for applicable personal devices without treating them as ABM-registered corporate assets.
- Worked toward enabling employees to authenticate with enterprise Microsoft credentials rather than relying exclusively on personal Apple accounts; supported centralized identity administration, application management, and corporate purchasing oversight.
- Drove employee adoption of enterprise-managed devices — resolved forgotten Apple account credentials and account-recovery issues, developed migration preparation procedures (backing up applicable files to OneDrive and preserving employee data and notes), and created employee-facing documentation and self-service troubleshooting instructions.
- Delivered Tier 1/2 support to 200+ employees across North America, collaborating with global IT teams in India and Europe in a 24/7 support model
- Maintained 95%+ SLA compliance triaging and resolving incidents and service requests in Zendesk
- Provisioned new-hire identities and devices — Entra ID accounts, M365 licensing, Intune-enrolled Windows and macOS endpoints, group memberships, and conditional access policies
- Managed complete new-hire equipment setups — laptops, mobile devices, printers, and software — ensuring day-one readiness
- Coordinated cross-time-zone incident handovers via written async handoffs (Zendesk, Teams) with teammates in India and Europe, reducing resolution gaps between regions
- Troubleshot hardware, software, network, and application issues end-to-end via Zoom, Teams, and remote-support tools, working directly with end users and business analysts
- Analyzed recurring ticket patterns and recommended infrastructure improvements, reducing repeat issues
- Partnered with development, QA, and business teams to deliver tested system changes with minimal production impact

### Service Desk Tech II

**Foundation Medicine (contract)** — Cambridge, MA | Oct 2023 – Mar 2024

- Provided PC and mobile-device support to 500+ employees and lab staff in a HIPAA-regulated healthcare environment, owning tickets from intake through root-cause resolution
- **Onboarded 15+ new hires per month** — AD account creation, M365 provisioning, laptop and mobile device configuration, and security/compliance enforcement
- Served as an escalation point during major incidents, executing business continuity procedures to minimize downtime
- Resolved VPN, remote access, network connectivity, and A/V issues for remote and on-site users across multiple sites
- Supported conference-room A/V and peripherals including printers, scanners, and network devices
- Achieved consistently high customer satisfaction ratings through responsive support and clear communication

### Service Desk Engineer _(master only — omitted from variants)_

**PSM Partners at Institute for Healthcare Improvement** — Boston, MA | Jun 2023 – Oct 2023

- Provided Level 1 support for Active Directory, Office 365, Azure AD, Microsoft Defender, and Intune
- Reviewed, triaged, and assigned tickets from ConnectWise service boards submitted via email, phone, and system alerts
- Maintained documentation for network, voice, server, and cloud systems
- Supported business continuity through proactive maintenance schedules and system monitoring
- Hit SLA targets consistently with strong first-call resolution for routine issues

### IT Specialist

**Ventus Therapeutics** — Waltham, MA | Jul 2022 – Jun 2023

- Co-managed the Microsoft 365 tenant for 100+ users — provisioning, licensing, security policies, and compliance configuration
- **Initiated and implemented Jira Service Management from scratch** for the three-person IT team supporting approximately 100 employees across the U.S. and Canada, where no formal ticket system existed. Researched the platform and evaluated its free agent tier as a cost-effective solution; configured standard workflows, SLAs, escalation paths, and request catalogs.
- Collaborated with a coworker to connect a shared support mailbox to Jira for automatic email-to-ticket creation; instructed employees to submit requests through the support email and showed them the portal for tracking — establishing centralized request tracking, cross-border visibility, operational accountability, and auditable support records.
- **Introduced GitHub Enterprise** for the development team — evaluated, procured, and deployed it, establishing branching standards and access controls
- **Established centralized SQL Server infrastructure** for lab data management — access, permissions, and backup procedures — improving data accessibility for researchers
- Supported a mixed Windows/macOS endpoint fleet, including imaging, configuration, and lifecycle management
- Managed IT asset inventory and lab equipment tracking, maintaining accurate records across the organization
- Led IT infrastructure setup during an office relocation — zero unplanned downtime

### Sr. Desktop Support Specialist _(master only — omitted from variants)_

**Pillar Biosciences** — Natick, MA | Feb 2022 – Jul 2022

- Managed the complete user lifecycle — onboarding, provisioning, equipment setup, and secure offboarding
- Troubleshot VPN and network connectivity using the FortiGate management portal, maintaining secure remote access
- Configured Microsoft Teams channels, distribution lists, and user permissions
- Supported conference-room A/V systems for meetings and events of 50+ attendees
- Delivered support across multiple office locations

### Sr. Desktop Support Specialist _(master only — Variants combine it with Pillar end dates)_

**Jounce Therapeutics** — Cambridge, MA | Jul 2021 – Feb 2022

- Created and configured virtual machines to meet user and business requirements
- Administered Box cloud storage — accounts, permissions, folder structures, and secure sharing
- Investigated Cortex XDR security alerts and resolved CyberArk SSO authentication issues
- Administered Cisco Meraki network infrastructure — dashboard monitoring, configuration, and troubleshooting
- Coordinated with external vendors on specialized lab equipment maintenance and repair

### Desktop Support Analyst

**Massachusetts General Hospital** — Boston, MA | May 2019 – Jul 2021

- **Key contributor to the OneView Windows 10 upgrade** — coordinated migrations for 200+ clinical workstations across Radiology at BWH and MGH with minimal clinical disruption
- **Co-developed an internal bug-tracking web application** for Radiation Oncology using JavaScript and Node.js
- Provided desk-side and remote support for Radiology (BWH) and Radiation Oncology (MGH) in a HIPAA-regulated environment
- Served as liaison between enterprise Information Systems teams and clinical end users, translating technical issues into clear communication
- Resolved escalated endpoint, account, and connectivity issues for clinicians and research staff under strict change-control procedures

---

## Military Service

### Specialist (E-4), 12W Carpentry and Masonry

**United States Army Reserve** — Kuwait / Ocala, FL | 2010 – 2018

- Deployed to Kuwait in support of Operation Inherent Resolve (Jul 2015 – May 2016), operating in a multinational joint-force environment with strict security, accountability, and operational standards
- Completed Search and Rescue training at the Florida State Fire College, Ocala, FL (Jul – Oct 2016) — emergency response, structured problem-solving, and high-pressure decision-making
- Maintained readiness across an 8-year service commitment through continuous training, equipment accountability, and disciplined execution within small, cross-functional teams

---

## Projects (superset)

- **PC Refresh Tracking Hub (Ross refresh, 2026)** — Offline-capable vanilla JavaScript web app: barcode serial capture, user/device/location records, status pipeline, deployment-wave calendar, non-destructive CSV import, JSON backup, printable status report; covered by a Node test suite
- **Command Center Dashboard with AI Agent Runners (2026)** — FastAPI + Jinja2 operations dashboard that launches Claude Code, OpenAI Codex, and OpenCode agents (job-lead scouting, posting reader, CV tailoring) with per-agent tool allowlists; checks agent definitions and permission rules before launch, validates agent output before publishing it, logs every run, and checks Claude/ChatGPT subscription usage before sending; covered by a pytest suite
- **Job-Application Autofill Extension (2026)** — Chrome (MV3) extension plus local Python helper that fills Greenhouse, Lever, Ashby, Workday, Indeed, and iCIMS forms from the resume; AI-drafted answers to open questions via Claude, OpenAI, or OpenRouter are always held for human review; API keys kept in the macOS Keychain; Playwright end-to-end tests
- **IT Management Playbook (2026)** — Authored a 50-module, vendor-neutral operations playbook: Day-1 takeover, hardware lifecycle, SOP governance, SaaS and people lifecycle, change/incident, and continuity — with a Python validator and confidentiality gate _(master only — omitted from variants)_
- **Jira Service Management Implementation (Ventus)** — Built an ITSM platform from scratch with workflows, SLAs, and request catalogs
- **SQL Server Infrastructure (Ventus)** — Designed and deployed centralized database infrastructure for lab data management
- **OneView — MGH/BWH Radiology Windows 10 Upgrade** — Coordinated OS migration across 200+ clinical workstations on two hospital campuses
- **Bug-Tracking Web App (MGH Radiation Oncology)** — Co-built an internal tool using JavaScript and Node.js to track departmental software bugs
