// IT-support tickets: printer-panel scenarios plus data-driven triage tickets (inspect, then fix).
export const itExercises = [
 {
  "id": "np-mask",
  "category": "Printers",
  "difficulty": 2,
  "title": "Printer mask typed wrong on the panel",
  "summary": "Right IP, but the printer panel has a /26 mask.",
  "ticket": "Ticket #1436 — After a firmware update the printer lost its settings and a technician retyped them on the panel. The IP looks right (192.168.10.50) but nobody can print.",
  "hints": [
   "Print the configuration page and read every line, not only the IP.",
   "The office subnet mask is 255.255.255.0.",
   "Type the correct mask on the printer front panel and apply."
  ],
  "kind": "netprinter",
  "data": {
   "scenario": "mask"
  }
 },
 {
  "id": "np-iptypo",
  "category": "Printers",
  "difficulty": 1,
  "title": "One digit missing in the printer port IP",
  "summary": "The Windows port points to 192.168.10.5 instead of .50.",
  "ticket": "Ticket #1443 — A new PC cannot print to the accounting printer. The port was created by hand. The printer’s address is on its configuration page.",
  "hints": [
   "Ping the port address: does anything answer?",
   "Print the config page and compare the address with the port, digit by digit.",
   "Correct the port address and print a test page."
  ],
  "kind": "netprinter",
  "data": {
   "scenario": "iptypo"
  }
 },
 {
  "id": "np-new",
  "category": "Printers",
  "difficulty": 3,
  "title": "Set up a brand-new printer",
  "summary": "Fresh from the box with a 169.254 address and no Windows port.",
  "ticket": "Ticket #1450 — A new printer was plugged into the network. It could not get a DHCP address. Give it a static IP from the reserved range 192.168.10.51–.59 (mask 255.255.255.0, gateway 192.168.10.1) on its front panel, then create the Windows port and print a test page.",
  "hints": [
   "Print the config page: 169.254.x.x is a self-assigned address, the printer found no DHCP server.",
   "Use the printer panel to set a static IP in 192.168.10.51–.59 with mask 255.255.255.0 and gateway 192.168.10.1.",
   "Type the same IP into the Windows port, then print the test page."
  ],
  "kind": "netprinter",
  "data": {
   "scenario": "newprinter"
  }
 },
 {
  "id": "ws-slow",
  "category": "Workstations",
  "difficulty": 1,
  "title": "The computer is very slow",
  "summary": "Everything takes minutes since last week.",
  "ticket": "Ticket #1501 — Marta from HR: \"My PC takes five minutes to start and then every program freezes.\" Find what is eating the machine and fix it without losing her files.",
  "hints": [
   "Open Task Manager first: what is using the CPU?",
   "Look at what starts with Windows.",
   "Disable the unneeded startup program. Reinstalling Windows is a last resort, not the first step."
  ],
  "kind": "triage",
  "data": {
   "device": "Marta’s PC",
   "symptom": "The desktop appears after five minutes and apps freeze.",
   "screen": {
    "broken": [
     "CPU 98%  Memory 71%",
     "Boot time: 5 min 12 s",
     "Top process: UpdHelper.exe"
    ],
    "fixed": [
     "CPU 12%  Memory 38%",
     "Boot time: 38 s",
     "Startup is clean"
    ]
   },
   "needs": [
    "startup"
   ],
   "actions": [
    {
     "id": "tm",
     "kind": "check",
     "label": "Open Task Manager",
     "result": "UpdHelper.exe (a third-party \"updater\") uses 94% CPU."
    },
    {
     "id": "disk",
     "kind": "check",
     "label": "Check free disk space",
     "result": "C: has 212 GB free of 476 GB. Disk space is fine."
    },
    {
     "id": "su",
     "kind": "check",
     "label": "List startup apps",
     "result": "14 startup items, 9 of them unknown updaters or toolbars."
    },
    {
     "id": "startup",
     "kind": "fix",
     "label": "Disable unneeded startup apps",
     "result": "Startup apps disabled. After a reboot the PC is fast again."
    },
    {
     "id": "clean",
     "kind": "fix",
     "label": "Run disk cleanup",
     "result": "Freed 1.2 GB. Nothing changes: the disk was never the problem."
    },
    {
     "id": "ram",
     "kind": "fix",
     "label": "Order more RAM",
     "result": "Memory was only 71% used. This would not fix it and costs money."
    },
    {
     "id": "reinstall",
     "kind": "fix",
     "label": "Reinstall Windows",
     "result": "Everything works, but Marta lost her local files and settings. Far too drastic.",
     "harm": 15
    }
   ]
  }
 },
 {
  "id": "ws-sound",
  "category": "Workstations",
  "difficulty": 1,
  "title": "No sound from the speakers",
  "summary": "Video plays but nothing is heard.",
  "ticket": "Ticket #1507 — Paul: \"My training video has no sound. The speakers are plugged in and switched on.\"",
  "hints": [
   "Check the volume mixer, not just the speaker knob.",
   "Which output device is Windows using?",
   "Unmute the app and pick Speakers as the default output."
  ],
  "kind": "triage",
  "data": {
   "device": "Paul’s PC",
   "symptom": "The video plays, but no sound comes out.",
   "screen": {
    "broken": [
     "Volume: 0%  (muted)",
     "Output: Monitor (HDMI)",
     "Speakers: not selected"
    ],
    "fixed": [
     "Volume: 60%",
     "Output: Speakers",
     "Sound OK"
    ]
   },
   "needs": [
    "unmute",
    "output"
   ],
   "actions": [
    {
     "id": "mix",
     "kind": "check",
     "label": "Open the volume mixer",
     "result": "The master volume is muted."
    },
    {
     "id": "dev",
     "kind": "check",
     "label": "Check the output device",
     "result": "Windows is sending sound to \"Monitor (HDMI)\", which has no speakers."
    },
    {
     "id": "cable",
     "kind": "check",
     "label": "Check the speaker cable",
     "result": "The speaker cable is in the green jack and the speakers are powered."
    },
    {
     "id": "unmute",
     "kind": "fix",
     "label": "Unmute and raise the volume",
     "result": "Volume set to 60%."
    },
    {
     "id": "output",
     "kind": "fix",
     "label": "Set Speakers as the default output",
     "result": "Default output changed to Speakers."
    },
    {
     "id": "driver",
     "kind": "fix",
     "label": "Reinstall the audio driver",
     "result": "Driver reinstalled. It was fine, so nothing changed."
    },
    {
     "id": "buy",
     "kind": "fix",
     "label": "Replace the speakers",
     "result": "New speakers would not help: the old ones work.",
     "harm": 5
    }
   ]
  }
 },
 {
  "id": "ws-monitor",
  "category": "Workstations",
  "difficulty": 1,
  "title": "Monitor says \"No signal\"",
  "summary": "The PC is on but the screen stays black.",
  "ticket": "Ticket #1513 — Lena: \"I came in and my screen shows No signal. The PC fans are running.\"",
  "hints": [
   "The PC is on, so look at the screen’s input source.",
   "Compare the cable port used on the PC with the input selected on the monitor.",
   "Switch the monitor input to match the cable."
  ],
  "kind": "triage",
  "data": {
   "device": "Lena’s desk",
   "symptom": "The monitor shows \"No signal\" and the PC fans are running.",
   "screen": {
    "broken": [
     "No signal",
     "Input: HDMI 1",
     "Cable in: DisplayPort"
    ],
    "fixed": [
     "Display OK",
     "Input: DisplayPort",
     "1920×1080"
    ]
   },
   "needs": [
    "input"
   ],
   "actions": [
    {
     "id": "led",
     "kind": "check",
     "label": "Check the PC power light",
     "result": "The PC is on and the fans run."
    },
    {
     "id": "osd",
     "kind": "check",
     "label": "Open the monitor menu",
     "result": "Input source is set to HDMI 1."
    },
    {
     "id": "cab",
     "kind": "check",
     "label": "Check the video cable",
     "result": "The cable is firmly seated, in a DisplayPort socket."
    },
    {
     "id": "input",
     "kind": "fix",
     "label": "Switch the input to DisplayPort",
     "result": "The picture appears."
    },
    {
     "id": "reboot",
     "kind": "fix",
     "label": "Restart the PC",
     "result": "Restarted. The monitor still looks at the wrong input."
    },
    {
     "id": "newmon",
     "kind": "fix",
     "label": "Replace the monitor",
     "result": "A new monitor would show the same: it was only on the wrong input.",
     "harm": 10
    }
   ]
  }
 },
 {
  "id": "ws-keyboard",
  "category": "Workstations",
  "difficulty": 2,
  "title": "Password is rejected",
  "summary": "The user is sure the password is right.",
  "ticket": "Ticket #1519 — Tomasz: \"Windows says my password is wrong, but I type it correctly. It contains the characters @ and Z.\"",
  "hints": [
   "Type the password into a visible field to see what actually appears.",
   "Compare the language indicator in the taskbar.",
   "Switch the layout back instead of resetting the password."
  ],
  "kind": "triage",
  "data": {
   "device": "Tomasz’s PC",
   "symptom": "Login fails: \"The password is incorrect\".",
   "screen": {
    "broken": [
     "Layout: PL (Polish)",
     "Typed \"@\" shows \"”\"",
     "Login failed"
    ],
    "fixed": [
     "Layout: EN-US",
     "Typed \"@\" shows \"@\"",
     "Login OK"
    ]
   },
   "needs": [
    "layout"
   ],
   "actions": [
    {
     "id": "vis",
     "kind": "check",
     "label": "Type it in a visible field",
     "result": "Pressing Shift+2 shows \" instead of @. The layout is not what he thinks."
    },
    {
     "id": "lang",
     "kind": "check",
     "label": "Check the language indicator",
     "result": "The indicator shows PL (Polish programmer) — changed by Alt+Shift."
    },
    {
     "id": "lock",
     "kind": "check",
     "label": "Check if the account is locked",
     "result": "The account is not locked: a single failed attempt."
    },
    {
     "id": "layout",
     "kind": "fix",
     "label": "Switch the layout to EN-US",
     "result": "Typed characters now match. Login works."
    },
    {
     "id": "reset",
     "kind": "fix",
     "label": "Reset his password",
     "result": "Password reset. It worked but was unnecessary and he must memorise a new one.",
     "harm": 3
    },
    {
     "id": "swkb",
     "kind": "fix",
     "label": "Replace the keyboard",
     "result": "The keyboard is fine.",
     "harm": 5
    }
   ]
  }
 },
 {
  "id": "ws-bsod",
  "category": "Workstations",
  "difficulty": 3,
  "title": "Blue screen after an update",
  "summary": "The PC restarts with a stop code every ten minutes.",
  "ticket": "Ticket #1524 — Katarzyna: \"Since yesterday’s update my laptop shows a blue screen every ten minutes.\" Find the cause and fix it with the smallest change.",
  "hints": [
   "Read the stop code and check what changed yesterday.",
   "The event log names a new driver.",
   "Roll the driver back. Do not wipe the laptop."
  ],
  "kind": "triage",
  "data": {
   "device": "Katarzyna’s laptop",
   "symptom": "Blue screen \"DRIVER_IRQL_NOT_LESS_OR_EQUAL\" about every ten minutes.",
   "screen": {
    "broken": [
     "STOP: DRIVER_IRQL_NOT_LESS_OR_EQUAL",
     "Module: netwtw10.sys",
     "Restarts every ~10 min"
    ],
    "fixed": [
     "No stop errors",
     "Uptime: 3 h",
     "Driver 22.10 (previous)"
    ]
   },
   "needs": [
    "rollback"
   ],
   "actions": [
    {
     "id": "code",
     "kind": "check",
     "label": "Read the stop code",
     "result": "DRIVER_IRQL_NOT_LESS_OR_EQUAL names netwtw10.sys, a Wi-Fi driver."
    },
    {
     "id": "upd",
     "kind": "check",
     "label": "Check yesterday’s updates",
     "result": "A Wi-Fi adapter driver (23.0) was installed yesterday."
    },
    {
     "id": "mem",
     "kind": "check",
     "label": "Run a memory test",
     "result": "No memory errors found."
    },
    {
     "id": "rollback",
     "kind": "fix",
     "label": "Roll back the Wi-Fi driver",
     "result": "Driver 22.10 restored. No more blue screens."
    },
    {
     "id": "safe",
     "kind": "fix",
     "label": "Boot in safe mode only",
     "result": "Safe mode works but the fault returns after a normal boot."
    },
    {
     "id": "wipe",
     "kind": "fix",
     "label": "Reinstall Windows",
     "result": "Fixes it, but the user loses her files. Too drastic.",
     "harm": 15
    }
   ]
  }
 },
 {
  "id": "ws-install",
  "category": "Workstations",
  "difficulty": 2,
  "title": "Cannot install software",
  "summary": "The installer asks for an administrator.",
  "ticket": "Ticket #1531 — Oskar from Design: \"I need Adobe Reader and the installer wants an admin password.\"",
  "hints": [
   "Check whether the program is approved in the software portal.",
   "Users should not be local administrators.",
   "Install it through the portal or with your admin account, not by changing his rights permanently."
  ],
  "kind": "triage",
  "data": {
   "device": "Oskar’s PC",
   "symptom": "The installer shows \"Administrator permission required\".",
   "screen": {
    "broken": [
     "Setup: needs administrator",
     "User: oskar (standard)",
     "Software portal: Reader available"
    ],
    "fixed": [
     "Adobe Reader installed",
     "User: oskar (standard)"
    ]
   },
   "needs": [
    "portal"
   ],
   "actions": [
    {
     "id": "who",
     "kind": "check",
     "label": "Check the user’s rights",
     "result": "Oskar is a standard user, as company policy requires."
    },
    {
     "id": "pol",
     "kind": "check",
     "label": "Is the program approved?",
     "result": "Adobe Reader is on the approved list and in the software portal."
    },
    {
     "id": "portal",
     "kind": "fix",
     "label": "Deploy it from the software portal",
     "result": "Reader installs silently with elevated rights. Done, and his account stays standard."
    },
    {
     "id": "admin",
     "kind": "fix",
     "label": "Make Oskar a local admin",
     "result": "Installed, but a user with admin rights can now install anything, malware included.",
     "harm": 15
    },
    {
     "id": "pass",
     "kind": "fix",
     "label": "Give him the admin password",
     "result": "Installed, but sharing the admin password breaks security policy.",
     "harm": 15
    }
   ]
  }
 },
 {
  "id": "mail-full",
  "category": "Email & remote",
  "difficulty": 2,
  "title": "Mailbox is full",
  "summary": "Outlook says no new mail can be received.",
  "ticket": "Ticket #1538 — Anna: \"I have not received e-mail since morning and Outlook shows a red bar: mailbox full.\"",
  "hints": [
   "Check the mailbox size and what is using it.",
   "Large attachments and Deleted Items count too.",
   "Archive old mail or empty Deleted Items. Never delete the whole mailbox."
  ],
  "kind": "triage",
  "data": {
   "device": "Anna’s Outlook",
   "symptom": "Red banner: \"Your mailbox is full (100%)\". Incoming mail is rejected.",
   "screen": {
    "broken": [
     "Mailbox: 50.0 / 50 GB (100%)",
     "New mail: blocked",
     "Largest folder: Deleted Items 18 GB"
    ],
    "fixed": [
     "Mailbox: 31 / 50 GB (62%)",
     "New mail: flowing"
    ]
   },
   "needs": [
    "empty"
   ],
   "actions": [
    {
     "id": "size",
     "kind": "check",
     "label": "Check mailbox size",
     "result": "50.0 GB of 50 GB used."
    },
    {
     "id": "top",
     "kind": "check",
     "label": "Find the biggest folders",
     "result": "Deleted Items holds 18 GB, Inbox 22 GB (mostly attachments)."
    },
    {
     "id": "arch",
     "kind": "check",
     "label": "Is archiving enabled?",
     "result": "No archive is set up for this account."
    },
    {
     "id": "empty",
     "kind": "fix",
     "label": "Empty Deleted Items (after confirming with Anna)",
     "result": "18 GB freed. Mail flows again."
    },
    {
     "id": "quota",
     "kind": "fix",
     "label": "Raise the quota to 200 GB",
     "result": "The quota is policy; raising it hides the cause.",
     "harm": 5
    },
    {
     "id": "delbox",
     "kind": "fix",
     "label": "Delete the whole mailbox",
     "result": "The mailbox and all her mail are gone. A serious mistake.",
     "harm": 20
    }
   ]
  }
 },
 {
  "id": "mail-vpn",
  "category": "Email & remote",
  "difficulty": 3,
  "title": "VPN will not connect",
  "summary": "Works in the office, fails from home.",
  "ticket": "Ticket #1545 — Jan (home office): \"The VPN client says certificate invalid. My internet works.\"",
  "hints": [
   "Certificates depend on the date and time.",
   "Check the clock on his laptop.",
   "Sync the time. Do not disable the firewall."
  ],
  "kind": "triage",
  "data": {
   "device": "Jan’s laptop (home)",
   "symptom": "VPN error: \"The server certificate is not valid yet\".",
   "screen": {
    "broken": [
     "Date: 14 March 2019",
     "Internet: connected",
     "VPN: certificate invalid"
    ],
    "fixed": [
     "Date: current",
     "Internet: connected",
     "VPN: connected"
    ]
   },
   "needs": [
    "time"
   ],
   "actions": [
    {
     "id": "net",
     "kind": "check",
     "label": "Test the internet connection",
     "result": "Websites load: the internet works."
    },
    {
     "id": "clock",
     "kind": "check",
     "label": "Check the date and time",
     "result": "The laptop clock shows 14 March 2019 (dead CMOS battery or time sync off)."
    },
    {
     "id": "cert",
     "kind": "check",
     "label": "Look at the certificate",
     "result": "Valid from 2024. It is \"not yet valid\" for a 2019 clock."
    },
    {
     "id": "time",
     "kind": "fix",
     "label": "Sync the clock with the time server",
     "result": "Clock corrected. The VPN connects."
    },
    {
     "id": "reinst",
     "kind": "fix",
     "label": "Reinstall the VPN client",
     "result": "Reinstalled, same error: the client was never the problem."
    },
    {
     "id": "fw",
     "kind": "fix",
     "label": "Turn the firewall off",
     "result": "No change, and the laptop is now unprotected.",
     "harm": 10
    }
   ]
  }
 },
 {
  "id": "mail-drive",
  "category": "Email & remote",
  "difficulty": 2,
  "title": "Shared drive missing",
  "summary": "The X: drive disappeared at home.",
  "ticket": "Ticket #1552 — Ewa: \"My X: drive shows a red cross when I work from home.\"",
  "hints": [
   "The drive is on the office network.",
   "Is she connected to the VPN?",
   "Connect the VPN, then the drive reconnects. Do not copy files to a USB stick as a workaround."
  ],
  "kind": "triage",
  "data": {
   "device": "Ewa’s laptop",
   "symptom": "Drive X: has a red cross and \"network path not found\".",
   "screen": {
    "broken": [
     "X: \\\\fileserver\\team",
     "Status: disconnected",
     "VPN: off"
    ],
    "fixed": [
     "X: \\\\fileserver\\team",
     "Status: connected",
     "VPN: on"
    ]
   },
   "needs": [
    "vpn"
   ],
   "actions": [
    {
     "id": "path",
     "kind": "check",
     "label": "Open the drive path",
     "result": "\"The network path was not found\" — the file server is not reachable."
    },
    {
     "id": "where",
     "kind": "check",
     "label": "Where is Ewa working?",
     "result": "She is at home, not on the office network."
    },
    {
     "id": "vpnst",
     "kind": "check",
     "label": "Check the VPN status",
     "result": "The VPN client is disconnected."
    },
    {
     "id": "vpn",
     "kind": "fix",
     "label": "Connect the VPN",
     "result": "VPN up. X: reconnects and her files are back."
    },
    {
     "id": "usb",
     "kind": "fix",
     "label": "Copy files to a USB stick",
     "result": "She could not even reach the files, and sensitive data on a USB stick is a policy breach.",
     "harm": 10
    },
    {
     "id": "remap",
     "kind": "fix",
     "label": "Remap the drive letter",
     "result": "Mapped again, still the same error: it is a connectivity problem."
    }
   ]
  }
 },
 {
  "id": "sec-phish",
  "category": "Security",
  "difficulty": 3,
  "title": "User entered a password on a fake page",
  "summary": "Phishing mail, credentials possibly stolen.",
  "ticket": "Ticket #1560 — Dorota: \"I clicked a link in an e-mail from ‘IT Support’ and typed my password. Then the page just reloaded.\"",
  "hints": [
   "Assume the password is compromised.",
   "Reset it and end every active session.",
   "Report the mail and check for rules created in her mailbox. Do not just wait."
  ],
  "kind": "triage",
  "data": {
   "device": "Dorota’s account",
   "symptom": "The user typed her password on a page that is not ours.",
   "screen": {
    "broken": [
     "Link: it-support-login.example.biz",
     "Password entered: yes",
     "Account: sign-ins from abroad"
    ],
    "fixed": [
     "Password reset",
     "Sessions revoked",
     "Incident reported"
    ]
   },
   "needs": [
    "reset",
    "revoke",
    "report"
   ],
   "actions": [
    {
     "id": "url",
     "kind": "check",
     "label": "Look at the link",
     "result": "The address is it-support-login.example.biz, not our company domain."
    },
    {
     "id": "log",
     "kind": "check",
     "label": "Check the sign-in log",
     "result": "Two sign-ins from another country, 4 minutes after the click."
    },
    {
     "id": "rule",
     "kind": "check",
     "label": "Check mailbox rules",
     "result": "A hidden rule forwards her mail to an outside address."
    },
    {
     "id": "reset",
     "kind": "fix",
     "label": "Reset her password",
     "result": "Password reset and a strong temporary one issued."
    },
    {
     "id": "revoke",
     "kind": "fix",
     "label": "Sign out all sessions and remove the rule",
     "result": "Attacker sessions ended and the forwarding rule removed."
    },
    {
     "id": "report",
     "kind": "fix",
     "label": "Report the phishing mail to security",
     "result": "Mail blocked company-wide; the sender is blacklisted."
    },
    {
     "id": "wait",
     "kind": "fix",
     "label": "Do nothing, it only reloaded",
     "result": "The attacker keeps access. This delays the damage reports.",
     "harm": 20
    }
   ]
  }
 }
];
