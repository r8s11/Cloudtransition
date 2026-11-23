# Mitsubishi MHK2: what the RedLINK sources establish

**The photographed controller is an MRCH2 marked `FW 06`. Mitsubishi identifies the MHK2 system as RedLINK 3.0. No source below establishes which cryptography that controller uses.** Use the Mitsubishi documents for compatibility, the FCC measurements for radio characteristics, and the other RedLINK sources only for the products they describe.

## Evidence specific to MHK2

| Source | Finding | Limit |
| --- | --- | --- |
| Owner-supplied photograph, rear battery-compartment label | Manufactured for Mitsubishi Electric US, Inc.; model `MRCH2`; FCC ID `HS9-MRCH2`; IC `573R-MRCH2`; IFT `RCPMAMR19-0767`; markings `2213` and `FW 06`. | The label connects this unit to the [FCC filing](https://fccid.io/HS9-MRCH2). It does not identify its cipher or radio silicon. The serial number, machine-readable code, and unredacted photo are not reproduced here. |
| [Mitsubishi MHK2 FAQ, p. 2](https://cdn.shopify.com/s/files/1/1016/1838/5172/files/MHK2_FAQ_v2020-03-10.pdf#page=2) | MHK1 uses RedLINK 2.0; MHK2 uses 3.0. MHK1 accessories do not work with MHK2. | A RedLINK logo is not a compatibility statement. MRCH2 is the controller; MIFH2 is its receiver. The receiver connects to the indoor unit’s CN105, directly or through Wireless Interface 2. Kumo’s Wi-Fi link is not this radio link. |
| [MRCH2 FCC test report, pp. 5, 12, 16, 21](https://fccid.io/m/804a2631ce0cc8dfe2d5fa33a9dac4043a908f00d56c9bb1d7497c8d7ea272db.pdf) | 50 hopping channels, reported centers spanning 903.000–926.394 MHz; 99% occupied bandwidth of 76.3–78.3 kHz at the tested channels. | Hopping is not encryption. The report supplies neither a packet format nor a cipher. |
| FCC internal photos: [MIFH2, p. 3](https://fccid.io/m/cd71ac8babbee65e11ecd2a01816c76ff1da5f489b304c0a6cad76cca90d2cbb.pdf#page=3) and [MRCH2, p. 4](https://fccid.io/m/0d3fa95cab29c54727cbf9c009d3d70d0e6a4a43fc583e080f1da2b156a856ec.pdf#page=4) | Receiver U3 reads `CC1312` / `R1F3`; the fainter controller marking is consistent with the same TI part. | These are filing samples, not a teardown of the photographed unit. The [TI CC1312R datasheet](https://www.ti.com/lit/ds/symlink/cc1312r.pdf) lists AES-128/256 hardware support; chip capability is not evidence of firmware use. |

## Indoor unit and smart-home path

| Source | Finding | Limit |
| --- | --- | --- |
| Owner-supplied photograph, indoor-unit nameplate | Model `MSZ-GL09NA`; service reference `MSZ-GL09NA-U2`; 208/230 V, 1-phase, 60 Hz; R410A. | The serial number and machine-readable code are not reproduced. The label does not say whether a Wi-Fi interface is installed. |
| [M-Series Controls Compatibility Table, form 202406](https://mylinkdrive.com/viewPdf?srcUrl=http%3A%2F%2Fs3.amazonaws.com%2Fenter.mehvac.com%2FDAMRoot%2FOriginal%2F10006%5CM_M-Series_Compatibility.pdf) | The MSY/MSZ-GL column lists CN105 remote controllers, interfaces and accessories as compatible. Note *1: MHK2 works with kumo cloud through Wireless Interface 2 or later. | The table is grouped by series and does not list the `-U2` suffix separately. |
| [`PAC-USWHS002-WF-2` submittal, 2021](https://mylinkdrive.com/viewPdf?srcUrl=http%3A%2F%2Fs3.amazonaws.com%2Fenter.mehvac.com%2FDAMRoot%2FOriginal%2F10009%5CM_Submittal_PAC-USWHS002-WF-2.pdf) | Page 3 lists MSZ/Y-GL as Wireless Interface 2-compatible. Page 2 says the Wireless Interface 2 + MHK2 combination supports the same indoor units. | Page 1 conflicts: only SEZ, SVZ, SLZ, P-Series and City Multi can power both devices. Confirm before buying. |
| [Application Note 3052](https://mylinkdrive.com/viewPdf?srcUrl=http%3A%2F%2Fs3.amazonaws.com%2Fenter.mehvac.com%2FDAMRoot%2FOriginal%2F10006%5CApplication+Note+3052+ME+-+Kumo+Touch+-+Connecting+an+MHK2+to+a+Wireless+Interface+2.pdf), [MHK2 installation manual, pp. 5–7](https://mylinkdrive.com/viewPdf?srcUrl=http%3A%2F%2Fs3.amazonaws.com%2Fenter.mehvac.com%2FDAMRoot%2FOriginal%2F10007%5CMHK2_Installation_Manual_2025_Update.pdf) | The Wireless Interface 2 connects to indoor-board CN105; MIFH2 plugs into its second CN105 port. Commission Wi-Fi before reconnecting the MHK2. Status can take up to five minutes to sync. | Installation guidance, not compatibility proof for this `-U2` revision. |
| [Home Assistant Mitsubishi Comfort integration](https://www.home-assistant.io/integrations/mitsubishi_comfort/) | Local polling every 60 seconds. Mode, setpoint, fan and vane control after Kumo Cloud discovery and credential retrieval. | Requires a Wi-Fi interface already registered; the page does not name MSZ-GL or MHK2. |

## Community projects: which side of the radio do they observe?

| Repository | Documented interface | Relevance to MRCH2 |
| --- | --- | --- |
| [LenShustek/RedLINK-Sniffer](https://github.com/LenShustek/RedLINK-Sniffer) · [2015 project notes](https://github.com/LenShustek/RedLINK-Sniffer/blob/dd0c703593dc24301e44c788a0f965d03a366dca/readme.txt) | Shustek observed the **SPI bus inside a Honeywell remote temperature sensor**, between its processor and TI CC1101 radio. | Not an over-the-air MRCH2 capture. The author names neither this controller nor the radio generation. Do not transfer sensor packet fields to MHK2. |
| [gotwalt/redlink](https://github.com/gotwalt/redlink) · [README](https://github.com/gotwalt/redlink/blob/318a2299a74490346f33f47000f646db256c6c0c/Readme.markdown) | Ruby client for Honeywell Total Connect Comfort’s hosted `MobileV2` service. Discovers locations and thermostats and refreshes thermostat data. Control and scheduling are listed as future work. | No local radio interface or named MRCH2 support. `MobileV2` is a service name, not RedLINK 2.0. |
| [bdwilson/redlink-api](https://github.com/bdwilson/redlink-api) · [README](https://github.com/bdwilson/redlink-api/blob/d809ad59dd0b67703ab4954f7eea15fd68309fde/README.md) | Perl client for the same hosted service; reads temperatures and setpoints and infers operating status. It credits Gotwalt. | Not a local gateway API, on-air decoder, or independent confirmation of thermostat operation. No MRCH2 compatibility test is documented. |

## Installation manuals: keep the equipment families separate

| Source | What it documents |
| --- | --- |
| [`69-2760.pdf` — VisionPRO Series with RedLINK 2.0](https://customer.resideo.com/resources/Techlit/TechLitDocuments/69-0000s/69-2760.pdf), local copy pp. 1–2 | Direct wiring, a wireless Equipment Interface Module (EIM), or a TrueZONE wireless adapter. Explicitly **2.0**; not an MRCH2 enrollment guide. |
| [`69-2091EFS.pdf` — RedLINK Wireless System With Equipment Interface Module](https://customer.resideo.com/resources/Techlit/TechLitDocuments/69-0000s/69-2091EFS.pdf), local copy pp. 1–2, 5–8 | FocusPRO thermostats link to a specific **THM5320R EIM**; accessories link to each EIM separately. The local 2008 edition has different pagination from the public copy. Enrollment behavior is not a description of key exchange. |
| [Honeywell Wireless Installation Manual, Harry Clark AC copy](https://harryclarkac.com/wp-content/uploads/2022/11/Honeywell-Wireless-Installation-Manual.pdf), `69-2090EFS-09`, pp. 1–5 | FocusPRO with **HZ322/HZ432 TrueZONE panel and wireless adapter**. This is the zoning guide, not a second copy of the THM5320R EIM guide. |
| [Honeywell Home RedLINK Wireless Adapter manual, Manuals+ mirror](https://manuals.plus/honeywell-home/redlink-wireless-adapter-manual) | Reference retained. The mirror blocked direct inspection (HTTP 403); no model number, compatibility claim, or security conclusion is attributed to it. |
| [Honeywell Home ElitePRO installation manual — Equipment Remote Module](https://docs.honeywellhome.com/elitepro-im/Installing%20Equipment%20Remote%20Module%20(if%20used).htm), “About the ERM4010” and “Installation” | An **ERM4010** links an ElitePRO thermostat to a boiler or compressor. The Connect button and solid-green LED document enrollment for that module. It is not the Mitsubishi MIFH2 and the guide does not specify cryptographic authentication. |

## Encryption: evidence versus hypothesis

[US 2024/0353136 A1](https://patents.google.com/patent/US20240353136A1/en), *Computerized systems and methods for compressed data communication between devices for a specifically configured network*, was published October 24, 2024. Applicant: Ademco Inc. In the description of Figure 1, network 104, RedLINK thermostats and sensors are examples of devices that **can** communicate “using encrypted signals.” That wording supports a RedLINK design possibility, not an implementation claim about MRCH2 `FW 06`.

For this unit, payload encryption, algorithm/mode (including AES), key size, per-device keys, pairing/key exchange, authentication after power loss, and replay protection are **unverified**. A successful enrollment or battery reconnection does not show whether a key was created, reused, or refreshed. Neither authenticated encryption nor an identifier-only design should be assumed when assessing a third-party hub.

**Proposed observation, not a result:** Record an idle baseline and timestamp repeated normal 72°F → 70°F changes, returning to 72°F between observations. A normal battery replacement, without resetting enrollment, offers a separate reconnection event. At 915 MHz and 2.4 MS/s, an ideal capture covers 913.8–916.2 MHz, only about 10% of the documented hop span. A quiet window is inconclusive. A repeated preamble can indicate synchronization; changing fields can reflect ordinary state or counters. Even a variable, high-entropy payload is not proof of encryption: encoding, whitening, or compression may explain it. A counter alone does not prove that stale messages are rejected. No packet layout, decoded MRCH2 packet, or security test result is asserted here.

### Local source copies

The three supplied originals were read from `/Users/roosevelt/Downloads/`. Public links above are for retrieval; SHA-256 identifies the exact local editions.

| File | SHA-256 |
| --- | --- |
| `69-2760.pdf` | `4df917d7d522410bb06e3a7fd3cb7f60abe6f7edead3177ef2d8d337cdcef38c` |
| `69-2091EFS.pdf` | `02530c0c22377ec4cff957f3e90311c4d8f83e000962acc9e6dd1ffdfc597405` |
| `US20240353136A1.pdf` | `9497b13266bdc847f8f59e45dfcb06e9954cf7d7fd788577d42444cbf506d9ca` |
