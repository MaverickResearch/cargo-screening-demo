/* The demo server of the cargo screening imitation, run by the browser (a service worker). Made by tools/build_site.py
   from web/sw/*.js; the settings and the prepared answers of the sample scans are in CONFIG. */
"use strict";

const CONFIG = {"base": "/cargo-screening-demo/", "build": "4fa2abbc7be9", "stateVersion": "demo-2", "product": "Cargo screening · Demo", "pin": "1111", "operator": "Guest", "operatorPin": "2222", "samples": [{"key": "s318", "kind": "container", "role": "seed", "source": "scanner", "size": [1853, 1088], "container": {"box": [85, 35, 1533, 931], "score": 0.9761}, "findings": [{"label": "Light machine gun", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.957, "bbox_full": [17.0, 428.0, 341.0, 752.0], "what": "A long, dense object with a barrel and stock outline lies among the cargo near the front wall.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "AK-type rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.951, "bbox_full": [584.0, 527.0, 786.0, 729.0], "what": "A long, dense object with a barrel and stock outline lies in the middle of the container.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 2}], "cargo": {"goods": "Car parts in wire-mesh boxes; cartons and sacks near the doors", "packing": "Wire-mesh boxes, loose cartons and sacks", "arrangement": "Two tiers along the whole length, almost to the ceiling", "fill": "Fully loaded (about 96% of the length)", "uniform": false}, "seconds": 28.3, "scan_id": "640101", "image_name": "HE_640101.tif", "manifest": "Car parts\nDrinks\nRice\nCement\nTextiles\nFood", "minutes_ago": 312, "review": {"by": "M. Haddad", "after": 6, "verdicts": "truth", "decision": "inspect", "note": "Two long guns behind the car parts. Truck sent to the inspection bay."}, "sha256": "1b93a79096f9f1b3430607729c8e4c6d2ee9d2ba69019e4395966dd09c812fe8", "input": {"mode": "I;16", "format": "TIFF", "size": [1853, 1088]}, "has16": true}, {"key": "s1188", "kind": "container", "role": "seed", "source": "upload", "size": [1902, 1088], "container": {"box": [86, 35, 1570, 938], "score": 0.9732}, "findings": [], "cargo": {"goods": "Coffee in bags, mattresses, loose cartons and sacks", "packing": "Sacks without pallets, mattresses on edge, loose cartons", "arrangement": "Along the whole length, almost to the ceiling", "fill": "Mostly full (about 90% of the length)", "uniform": false}, "seconds": 23.8, "file": "TRK-0423.tif", "minutes_ago": 281, "review": {"by": "J. Ortega", "after": 3, "verdicts": "truth", "decision": "clear"}, "sha256": "f2cfc88a82e5a316163de1164ba096530d1f5ceadb92fdf61c121ed4bd47d439", "input": {"mode": "I;16", "format": "TIFF", "size": [1902, 1088]}, "has16": true}, {"key": "s596", "kind": "container", "role": "seed", "source": "scanner", "size": [1933, 1088], "container": {"box": [90, 48, 1599, 923], "score": 0.9665}, "findings": [{"label": "Cartridges", "type": "ammunition", "category": "ammunition", "severity": "high", "confidence": 0.927, "bbox_full": [260.0, 246.0, 380.0, 366.0], "what": "Rows of small, very dense cylinders packed in a box are visible near the front wall.", "why": "Their size and density match cartridges; ammunition is a controlled item.", "truth": "false_alarm", "id": 1}, {"label": "Pistol", "type": "handgun", "category": "weapon", "severity": "high", "confidence": 0.955, "bbox_full": [870.0, 800.0, 990.0, 920.0], "what": "A small, dense L-shaped object with a grip and a short barrel is visible in the middle of the container.", "why": "Its outline and density match a handgun, a prohibited weapon.", "truth": "threat", "id": 2}, {"label": "Shotgun shells", "type": "ammunition", "category": "ammunition", "severity": "high", "confidence": 0.952, "bbox_full": [1509.0, 660.0, 1629.0, 780.0], "what": "Rows of small, very dense cylinders packed in a box are visible near the doors.", "why": "Their size and density match cartridges; ammunition is a controlled item.", "truth": "threat", "id": 3}, {"label": "Pistol", "type": "handgun", "category": "weapon", "severity": "high", "confidence": 0.949, "bbox_full": [1510.0, 818.0, 1630.0, 938.0], "what": "A small, dense L-shaped object with a grip and a short barrel is visible near the doors.", "why": "Its outline and density match a handgun, a prohibited weapon.", "truth": "threat", "id": 4}], "cargo": {"goods": "Liquid in steel drums", "packing": "200 L steel drums", "arrangement": "Upright, two tiers along the whole length", "fill": "Fully loaded (about 95% of the length)", "uniform": true}, "seconds": 33.0, "scan_id": "640102", "image_name": "HE_640102.tif", "manifest": "Water in steel drums", "minutes_ago": 236, "review": {"by": "J. Ortega", "after": 9, "verdicts": "truth", "false_alarm_note": "Hand tool between the drums.", "pin": "Drums at the doors look denser than the rest: open two of them.", "decision": "inspect"}, "sha256": "ac3535b405c41f47180c1556c0fa9105559410fbc83f66d0f8d32ffe3b670c43", "input": {"mode": "I;16", "format": "TIFF", "size": [1933, 1088]}, "has16": true}, {"key": "f73", "kind": "flatbed", "role": "seed", "source": "scanner", "size": [1931, 1088], "container": {"box": [84, 135, 1734, 951], "score": 0.5324}, "findings": [{"label": "AK-type rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.947, "bbox_full": [671.0, 620.0, 791.0, 740.0], "what": "A long, dense object with a barrel and stock outline lies inside a crate in the middle of the deck.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "Shotgun", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.946, "bbox_full": [771.0, 612.0, 939.0, 780.0], "what": "A long, dense object with a barrel and stock outline lies inside a crate in the middle of the deck.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 2}], "cargo": {"goods": "Goods in three plywood crates", "packing": "Plywood crates", "arrangement": "From the front of the deck to the middle; the rear is empty", "fill": "Partly loaded (about half of the deck)", "uniform": true}, "seconds": 29.8, "scan_id": "640103", "image_name": "HE_640103.tif", "manifest": "Machine parts in crates", "load_box": [63, 240, 1068, 978], "minutes_ago": 201, "review": {"by": "M. Haddad", "after": 4, "region": "load", "verdicts": "truth", "decision": "inspect", "note": "Flatbed, no container. Analysed the load area: two long guns in the front crate."}, "sha256": "b129fbb72590e99f76839b08ba4bd48eff27e6c30238732c1c7f15e987ae165f", "input": {"mode": "I;16", "format": "TIFF", "size": [1931, 1088]}, "has16": true}, {"key": "s1735", "kind": "container", "role": "seed", "source": "scanner", "size": [1967, 1088], "container": {"box": [471, 36, 1252, 856], "score": 0.9934}, "findings": [{"label": "Dense object", "type": null, "category": "foreign_object", "severity": "medium", "confidence": 0.91, "bbox_full": [1038.0, 632.0, 1182.0, 776.0], "what": "A compact, very dense object that stands out from the surrounding goods is visible near the doors.", "why": "The object does not match the declared goods and is dense enough to hide other items.", "truth": "false_alarm", "id": 1}], "cargo": {"goods": "Electric motors in plywood crates", "packing": "Plywood crates", "arrangement": "Along the whole length; a sack on top in the middle", "fill": "Mostly full (about 80% of the length)", "uniform": true}, "seconds": 26.9, "scan_id": "640104", "image_name": "HE_640104.tif", "manifest": "Electric motors\nSugar", "minutes_ago": 152, "review": {"by": "J. Ortega", "after": 5, "verdicts": "truth", "false_alarm_note": "Motor housing, matches the manifest.", "decision": "clear"}, "sha256": "58118db014167dda63640e86fbf5044f8f6db54b002636e2dde74aa99b534044", "input": {"mode": "I;16", "format": "TIFF", "size": [1967, 1088]}, "has16": true}, {"key": "s669", "kind": "container", "role": "seed", "source": "scanner", "size": [2509, 1088], "container": {"box": [116, 35, 2073, 926], "score": 0.9918}, "findings": [{"label": "RPG launcher", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.989, "bbox_full": [1456.0, 608.0, 1632.0, 784.0], "what": "A straight, dense tube with a grip and a sight lies among the cargo near the doors.", "why": "Its shape matches a rocket launcher, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "Hand grenades", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.98, "bbox_full": [1622.0, 679.0, 1742.0, 799.0], "what": "A compact, very dense oval object with a lever at the top is visible among the cargo near the doors.", "why": "Its shape and internal structure match a hand grenade, an explosive device.", "truth": "threat", "id": 2}, {"label": "AK-type rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.989, "bbox_full": [1730.0, 683.0, 1867.0, 820.0], "what": "A long, dense object with a barrel and stock outline lies among the cargo near the doors.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 3}], "cargo": {"goods": "Paper reels", "packing": "Standing reels without packaging", "arrangement": "Upright along the whole length, almost to the ceiling", "fill": "Mostly full (about 83% of the length)", "uniform": true}, "seconds": 30.8, "scan_id": "640105", "image_name": "HE_640105.tif", "manifest": "Paper reels", "minutes_ago": 76, "sha256": "0c9e694677ffa69c496a41115f15347c08469537753fc796aa396b240b5ebfc0", "input": {"mode": "I;16", "format": "TIFF", "size": [2509, 1088]}, "has16": true}, {"key": "f579", "kind": "flatbed", "role": "seed", "source": "scanner", "size": [2510, 1088], "container": {"box": [116, 88, 2259, 912], "score": 0.6051}, "findings": [{"label": "Revolver", "type": "handgun", "category": "weapon", "severity": "high", "confidence": 0.941, "bbox_full": [420.0, 512.0, 540.0, 632.0], "what": "A small, dense L-shaped object with a grip and a short barrel is visible inside a crate at the front of the deck.", "why": "Its outline and density match a handgun, a prohibited weapon.", "truth": "threat", "id": 1}], "cargo": {"goods": "Goods in a large plywood crate; a bare pallet", "packing": "Plywood crate, pallet", "arrangement": "Crate at the front of the deck, pallet in the middle", "fill": "Lightly loaded (about a third of the deck)", "uniform": false}, "seconds": 29.7, "scan_id": "640106", "image_name": "HE_640106.tif", "manifest": "Crated equipment\nPallet", "load_box": [86, 103, 1592, 929], "minutes_ago": 41, "sha256": "6b2482e7f2d01895b3fae6cc5e8104e295c40b24a9753296828598fa60ee6f7d", "input": {"mode": "I;16", "format": "TIFF", "size": [2510, 1088]}, "has16": true}, {"key": "s960", "kind": "container", "role": "seed", "source": "upload", "size": [2187, 1088], "container": {"box": [101, 85, 1811, 901], "score": 0.9901}, "findings": [], "cargo": {"goods": "Textiles, drinks, food, hardware and tiles in cartons", "packing": "Cartons on pallets", "arrangement": "One tier along the whole length", "fill": "Fully loaded (about 90% of the length)", "uniform": false}, "seconds": 26.6, "file": "TRK-0431.tif", "minutes_ago": 12, "sha256": "7acd5ac7b7930ee768d2f0d8b9288632dd17fb23d198f494b85727e593c4f777", "input": {"mode": "I;16", "format": "TIFF", "size": [2187, 1088]}, "has16": true}, {"key": "s1461", "kind": "container", "role": "feed", "source": "scanner", "size": [2151, 1088], "container": {"box": [94, 35, 1790, 891], "score": 0.9826}, "findings": [{"label": "Rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.965, "bbox_full": [1396.0, 519.0, 1578.0, 701.0], "what": "A long, dense object with a barrel and stock outline lies near the doors.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "AK-type rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.98, "bbox_full": [1438.0, 596.0, 1568.0, 726.0], "what": "A long, dense object with a barrel and stock outline lies near the doors.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 2}], "cargo": {"goods": "Hardware and food in cartons, drinks, concrete blocks", "packing": "Goods on pallets, loose cartons and sacks", "arrangement": "From the middle to the doors; the front half is empty", "fill": "Lightly loaded (about 19% of the length)", "uniform": false}, "seconds": 28.1, "scan_id": "640107", "image_name": "HE_640107.tif", "manifest": "Hardware\nDrinks\nConcrete blocks\nCement\nFood", "sha256": "05760039e33f2411cd8c091f55dd965bf696dd36067c88d5dbaa14dac580286d", "input": {"mode": "I;16", "format": "TIFF", "size": [2151, 1088]}, "has16": true}, {"key": "s856", "kind": "container", "role": "feed", "source": "scanner", "size": [2110, 1088], "container": {"box": [98, 35, 1746, 924], "score": 0.9798}, "findings": [{"label": "Long guns", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.971, "bbox_full": [374.0, 266.0, 564.0, 456.0], "what": "Several long, dense objects with barrel and stock outlines lie side by side in the middle of the container.", "why": "Their shapes and density match firearms, prohibited weapons.", "truth": "threat", "id": 1}, {"label": "AK-type rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.989, "bbox_full": [389.0, 394.0, 509.0, 514.0], "what": "A long, dense object with a barrel and stock outline lies in the middle of the container.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 2}, {"label": "Revolver", "type": "handgun", "category": "weapon", "severity": "high", "confidence": 0.978, "bbox_full": [523.0, 377.0, 643.0, 497.0], "what": "A small, dense L-shaped object with a grip and a short barrel is visible in the middle of the container.", "why": "Its outline and density match a handgun, a prohibited weapon.", "truth": "threat", "id": 3}, {"label": "Rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.918, "bbox_full": [1230.0, 656.0, 1459.0, 885.0], "what": "A long, dense object with a barrel and stock outline lies among the cargo in the middle of the container.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "false_alarm", "id": 4}], "cargo": {"goods": "Cement in bags, drinks, loose cartons", "packing": "Sacks and goods on pallets, loose cartons", "arrangement": "Along the whole length, almost to the ceiling", "fill": "Mostly full (about 86% of the length)", "uniform": false}, "seconds": 33.1, "scan_id": "640108", "image_name": "HE_640108.tif", "manifest": "Cement\nDrinks\nPaper\nTiles\nHousehold goods", "sha256": "8580fe3536425fcb1361871fa6b5116fd49269fe8bf2683e84e4210de8c26dca", "input": {"mode": "I;16", "format": "TIFF", "size": [2110, 1088]}, "has16": true}, {"key": "f296", "kind": "flatbed", "role": "feed", "source": "scanner", "size": [2492, 1088], "container": {"box": [112, 36, 2190, 932], "score": 0.5226}, "findings": [], "cargo": {"goods": "A machine tool and goods in six wooden crates", "packing": "Board, plywood and slatted crates", "arrangement": "Tall crates along the whole deck", "fill": "Mostly full (about 81% of the deck)", "uniform": false}, "seconds": 26.4, "scan_id": "640109", "image_name": "HE_640109.tif", "manifest": "Machine tool\nCrated goods", "load_box": [100, 115, 2211, 958], "sha256": "9159d8eeb848b6ac192e013986bbb9d147096251aa58f910cbcef8309c27dd2c", "input": {"mode": "I;16", "format": "TIFF", "size": [2492, 1088]}, "has16": true}, {"key": "s1622", "kind": "container", "role": "feed", "source": "scanner", "size": [1983, 1088], "container": {"box": [91, 88, 1642, 878], "score": 0.978}, "findings": [{"label": "Hand grenades", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.974, "bbox_full": [352.0, 746.0, 472.0, 866.0], "what": "A compact, very dense oval object with a lever at the top is visible near the front wall.", "why": "Its shape and internal structure match a hand grenade, an explosive device.", "truth": "threat", "id": 1}, {"label": "Shotgun shells", "type": "ammunition", "category": "ammunition", "severity": "high", "confidence": 0.99, "bbox_full": [456.0, 612.0, 576.0, 732.0], "what": "Rows of small, very dense cylinders packed in a box are visible among the cargo near the front wall.", "why": "Their size and density match cartridges; ammunition is a controlled item.", "truth": "threat", "id": 2}, {"label": "Cartridges", "type": "ammunition", "category": "ammunition", "severity": "high", "confidence": 0.955, "bbox_full": [980.0, 730.0, 1100.0, 850.0], "what": "Rows of small, very dense cylinders packed in a box are visible in the middle of the container.", "why": "Their size and density match cartridges; ammunition is a controlled item.", "truth": "threat", "id": 3}, {"label": "Ammunition cans", "type": "ammunition", "category": "ammunition", "severity": "high", "confidence": 0.983, "bbox_full": [1199.0, 637.0, 1319.0, 757.0], "what": "Metal boxes with dense, regular contents stand near the doors.", "why": "Their shape and contents match ammunition boxes; ammunition is a controlled item.", "truth": "threat", "id": 4}], "cargo": {"goods": "Postal pallets", "packing": "Post pallets with bar and open sides", "arrangement": "One tier along the floor", "fill": "Partly loaded (about 48% of the length)", "uniform": true}, "seconds": 32.0, "scan_id": "640110", "image_name": "HE_640110.tif", "manifest": "Postal pallets", "sha256": "f8363a321ad57fbb927b91d37b1c06bdf7836b902fde64229f89071740050e50", "input": {"mode": "I;16", "format": "TIFF", "size": [1983, 1088]}, "has16": true}, {"key": "s518", "kind": "container", "role": "feed", "source": "scanner", "size": [2530, 1088], "container": {"box": [117, 89, 2094, 892], "score": 0.965}, "findings": [{"label": "Shotgun", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.977, "bbox_full": [924.0, 498.0, 1183.0, 757.0], "what": "A long, dense object with a barrel and stock outline lies near the doors.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "Anti-tank mine", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.956, "bbox_full": [1722.0, 354.0, 1842.0, 474.0], "what": "A flat, dense disc-shaped object with a fuze well in the centre lies inside the cargo near the doors.", "why": "Its shape and mass match an anti-tank mine, an explosive device.", "truth": "threat", "id": 2}], "cargo": {"goods": "Car parts in wire-mesh boxes, big bags of sand, loose sacks", "packing": "Wire-mesh boxes, big bags, loose sacks and cartons", "arrangement": "Two tiers near the doors; the front of the container is empty", "fill": "Lightly loaded (about 29% of the length)", "uniform": false}, "seconds": 29.2, "scan_id": "640111", "image_name": "HE_640111.tif", "manifest": "Sand\nCar parts\nDrinks\nRice\nSugar", "sha256": "12d83debca50c140cc446738bc7b20ea6c2605d91c7f6455d3ec2299e7defe0e", "input": {"mode": "I;16", "format": "TIFF", "size": [2530, 1088]}, "has16": true}, {"key": "s1691", "kind": "container", "role": "feed", "source": "scanner", "size": [1770, 1088], "container": {"box": [427, 35, 1117, 906], "score": 0.991}, "findings": [{"label": "Pistol", "type": "handgun", "category": "weapon", "severity": "high", "confidence": 0.971, "bbox_full": [514.0, 616.0, 634.0, 736.0], "what": "A small, dense L-shaped object with a grip and a short barrel is visible among the cargo near the front wall.", "why": "Its outline and density match a handgun, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "Cartridges", "type": "ammunition", "category": "ammunition", "severity": "high", "confidence": 0.914, "bbox_full": [712.0, 331.0, 833.0, 452.0], "what": "Rows of small, very dense cylinders packed in a box are visible in the middle of the container.", "why": "Their size and density match cartridges; ammunition is a controlled item.", "truth": "false_alarm", "id": 2}], "cargo": {"goods": "Sawn timber; cartons and sacks of food and household goods", "packing": "Lumber packs, loose cartons and sacks", "arrangement": "Timber in three tiers in the middle, cartons low near the doors", "fill": "Mostly full (about 71% of the length)", "uniform": false}, "seconds": 25.3, "scan_id": "640112", "image_name": "HE_640112.tif", "manifest": "Sawn pine\nDrinks\nSugar\nRice\nTextiles\nHousehold goods", "sha256": "8a235a58f99c749140c20142b63614b708395c44934e0d41ec03175e4f67dacb", "input": {"mode": "I;16", "format": "TIFF", "size": [1770, 1088]}, "has16": true}, {"key": "s1106", "kind": "container", "role": "feed", "source": "scanner", "size": [2354, 1088], "container": {"box": [109, 36, 1949, 920], "score": 0.9843}, "findings": [{"label": "Rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.907, "bbox_full": [212.0, 374.0, 359.0, 521.0], "what": "A long, dense object with a barrel and stock outline lies near the front wall.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "false_alarm", "id": 1}, {"label": "Light machine gun", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.968, "bbox_full": [612.0, 530.0, 919.0, 837.0], "what": "A long, dense object with a barrel and stock outline lies among the cargo in the middle of the container.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 2}, {"label": "AK-type rifle", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.96, "bbox_full": [858.0, 706.0, 1011.0, 859.0], "what": "A long, dense object with a barrel and stock outline lies among the cargo in the middle of the container.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 3}, {"label": "Artillery round", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.961, "bbox_full": [862.0, 757.0, 985.0, 880.0], "what": "An elongated, very dense projectile with a pointed nose lies among the cargo in the middle of the container.", "why": "Its shape matches an artillery or mortar round, an explosive device.", "truth": "threat", "id": 4}], "cargo": {"goods": "Sugar in bags", "packing": "Sacks stacked without pallets", "arrangement": "Along the whole length, almost to the ceiling", "fill": "Fully loaded (about 96% of the length)", "uniform": true}, "seconds": 31.7, "scan_id": "640113", "image_name": "HE_640113.tif", "manifest": "Sugar", "sha256": "f21968b857a6462c5e04aba3ddb560e9924d67c9fe37d2944f371eb43f603918", "input": {"mode": "I;16", "format": "TIFF", "size": [2354, 1088]}, "has16": true}, {"key": "s297", "kind": "container", "role": "feed", "source": "scanner", "size": [2464, 1088], "container": {"box": [113, 35, 2039, 938], "score": 0.9726}, "findings": [{"label": "Rifle with scope", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.943, "bbox_full": [440.0, 628.0, 644.0, 832.0], "what": "A long, dense object with a barrel and stock outline lies near the front wall.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 1}, {"label": "Hand grenade", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.944, "bbox_full": [608.0, 774.0, 728.0, 894.0], "what": "A compact, very dense oval object with a lever at the top is visible near the front wall.", "why": "Its shape and internal structure match a hand grenade, an explosive device.", "truth": "threat", "id": 2}, {"label": "Explosive charges", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.988, "bbox_full": [674.0, 683.0, 794.0, 803.0], "what": "Dense rectangular blocks packed together lie near the front wall.", "why": "Their uniform density and shape match explosive charges.", "truth": "threat", "id": 3}], "cargo": {"goods": "A granite block on timber blocking", "packing": "Unpacked block, wooden blocking", "arrangement": "One block in the middle, low on the floor", "fill": "Lightly loaded (about 10% of the length)", "uniform": true}, "seconds": 33.2, "scan_id": "640114", "image_name": "HE_640114.tif", "manifest": "Granite block\nTimber blocking", "sha256": "56d266332a98004109c8294c7b6a2240afab91fd1b47b585d397c2da942a4380", "input": {"mode": "I;16", "format": "TIFF", "size": [2464, 1088]}, "has16": true}, {"key": "s161", "kind": "container", "role": "feed", "source": "scanner", "size": [1950, 1088], "container": {"box": [472, 61, 1232, 869], "score": 0.961}, "findings": [{"label": "Rifle with scope", "type": "rifle", "category": "weapon", "severity": "high", "confidence": 0.95, "bbox_full": [810.0, 598.0, 972.0, 760.0], "what": "A long, dense object with a barrel and stock outline lies in the middle of the container.", "why": "Its shape and density match a firearm, a prohibited weapon.", "truth": "threat", "id": 1}], "cargo": {"goods": "Cabinets in cartons, a carton of food, a sack of rice", "packing": "Cartons and sacks", "arrangement": "Near the doors; most of the length is empty", "fill": "Lightly loaded (about 15% of the length)", "uniform": false}, "seconds": 25.6, "scan_id": "640115", "image_name": "HE_640115.tif", "manifest": "Cabinets\nFood\nRice", "sha256": "b7088a708208b1fc8c9ecae3e0465ee88d3fe0a752e4d4abe01bd3ebd73536bb", "input": {"mode": "I;16", "format": "TIFF", "size": [1950, 1088]}, "has16": true}, {"key": "s1852", "kind": "container", "role": "feed", "source": "scanner", "size": [2069, 1088], "container": {"box": [88, 57, 1701, 976], "score": 0.9899}, "findings": [{"label": "Hand grenade", "type": "grenade", "category": "explosive", "severity": "high", "confidence": 0.969, "bbox_full": [1475.0, 697.0, 1595.0, 817.0], "what": "A compact, very dense oval object with a lever at the top is visible near the doors.", "why": "Its shape and internal structure match a hand grenade, an explosive device.", "truth": "threat", "id": 1}], "cargo": {"goods": "Postal pallets and drinks in cartons", "packing": "Post pallets, cartons on a pallet", "arrangement": "Low along the floor, with a gap near the doors", "fill": "Lightly loaded (about 32% of the length)", "uniform": false}, "seconds": 26.0, "scan_id": "640116", "image_name": "HE_640116.tif", "manifest": "Postal pallets\nDrinks", "sha256": "83a70f1dae4fd4b731b854a6979f261304adf016a13d433bfe1406288821ef8a", "input": {"mode": "I;16", "format": "TIFF", "size": [2069, 1088]}, "has16": true}]};

// ---- 10_util.js ----
/* Small helpers: the clock and the product's time formats, answers in the shapes FastAPI gives, escaping. */

const BASE = CONFIG.base;
const BUILD = CONFIG.build;
const TEXT = new TextEncoder();

const now = () => Date.now() / 1000;            // seconds, as time.time() of the server
const pad = (n, w = 2) => String(n).padStart(w, "0");
const round1 = x => Math.round(x * 10) / 10;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// datetime.fromtimestamp(ts).astimezone().isoformat(timespec="seconds"): local time with its offset
function iso(ts) {
  const d = new Date(Math.floor(ts) * 1000), off = -d.getTimezoneOffset(), a = Math.abs(off);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" +
    pad(d.getMinutes()) + ":" + pad(d.getSeconds()) + (off >= 0 ? "+" : "-") + pad(Math.floor(a / 60)) + ":" + pad(a % 60);
}
// datetime.fromtimestamp(ts, timezone.utc).isoformat(timespec="seconds")
function utcIso(ts) { return new Date(Math.floor(ts) * 1000).toISOString().slice(0, 19) + "+00:00"; }
// the time part of a result id: %Y%m%d-%H%M%S, local
function stamp(ts) {
  const d = new Date(Math.floor(ts) * 1000);
  return "" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) +
    pad(d.getSeconds());
}

// pathlib's name and stem of a file name
function pathName(p) { const s = String(p || ""); return s.slice(s.lastIndexOf("/") + 1); }
function stem(p) {
  const name = pathName(p), i = name.lastIndexOf(".");
  return i > 0 && i < name.length - 1 ? name.slice(0, i) : name;
}

const ridOk = rid => /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,159}$/.test(rid) && !rid.includes("..");

// ---------- answers ----------
function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {status, headers: {"Content-Type": "application/json", ...headers}});
}
const detail = (status, text) => json({detail: text}, status);
const notFound = () => detail(404, "Not Found");
function html(text, status = 200) {
  return new Response(text, {status, headers: {"Content-Type": "text/html; charset=utf-8"}});
}
function redirect(path, status) { return Response.redirect(new URL(BASE + path, self.location.origin).href, status); }
function bytesResponse(buf, type, headers = {}) {
  return new Response(buf, {headers: {"Content-Type": type, ...headers}});
}

// markupsafe's escaping, as the templates have it
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&#34;", "'": "&#39;"})[c]);

// ---------- one change at a time ----------
let CHAIN = Promise.resolve();
function serial(fn) {
  const run = CHAIN.then(fn, fn);
  CHAIN = run.then(() => {}, () => {});
  return run;
}

// ---------- randomness, digests ----------
function randomBelow(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
function b64(bytes) { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); }
function unb64(text) { return Uint8Array.from(atob(text), c => c.charCodeAt(0)); }
async function sha256hex(buf) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  return Array.from(h, b => b.toString(16).padStart(2, "0")).join("");
}

// a form field as FastAPI reads a bool
function formBool(value, fallback) {
  if (value === null || value === undefined) return fallback;
  const v = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on", "t", "y"].includes(v)) return true;
  if (["false", "0", "no", "off", "f", "n"].includes(v)) return false;
  return fallback;
}
function intParam(value, fallback) {
  if (value === null || value === undefined || !/^-?\d+$/.test(value.trim())) return fallback;
  return parseInt(value, 10);
}

// ---- 20_store.js ----
/* What the demo server keeps, in this browser (IndexedDB "he-demo"): the scans and their reviews (results), the runs
of the analysis (jobs), the scanner's packages (queue), the pictures of images uploaded here (blobs), the review log
(log) and the rest (kv: settings, accounts, the scanner, the login). Everything is read once when the service worker
starts and kept in memory; a change is written before the request that made it is answered (flush). Without
IndexedDB (some private windows) it all lives in memory only, until the browser stops the service worker. */

const DB_NAME = "he-demo";
const M = {kv: new Map(), results: new Map(), jobs: new Map(), queue: new Map(), log: [], blobs: new Map()};
const DIRTY = {kv: new Set(), results: new Set(), jobs: new Set(), queue: new Set(), log: []};
let DB = null;
let LOADED = null;

function openDb() {
  return new Promise(resolve => {
    let req;
    try { req = indexedDB.open(DB_NAME, 1); } catch (e) { resolve(null); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of ["kv", "results", "jobs", "queue", "blobs"]) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
      if (!db.objectStoreNames.contains("log")) db.createObjectStore("log", {autoIncrement: true});
    };
    req.onsuccess = () => {
      const db = req.result;
      // reset.html deletes the database: let it go, and start from what is there at the next request
      db.onversionchange = () => { db.close(); if (DB === db) { DB = null; LOADED = null; } };
      resolve(db);
    };
    req.onerror = () => resolve(null);
  });
}

const txDone = tx => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error || new Error("aborted"));
});
const reqResult = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

function ready() {
  if (!LOADED) LOADED = load().catch(e => { LOADED = null; throw e; });
  return LOADED;
}

async function load() {
  DB = await openDb();
  for (const k of ["kv", "results", "jobs", "queue", "blobs"]) M[k].clear();
  M.log = [];
  for (const k of ["kv", "results", "jobs", "queue"]) DIRTY[k].clear();
  DIRTY.log = [];
  if (DB) {
    const tx = DB.transaction(["kv", "results", "jobs", "queue", "log"], "readonly");
    const read = async name => {
      const store = tx.objectStore(name);
      const [keys, values] = await Promise.all([reqResult(store.getAllKeys()), reqResult(store.getAll())]);
      keys.forEach((k, i) => M[name].set(k, values[i]));
    };
    const [, , , , log] = await Promise.all([read("kv"), read("results"), read("jobs"), read("queue"),
      reqResult(tx.objectStore("log").getAll())]);
    M.log = log;
  }
  if (M.kv.get("state_version") !== CONFIG.stateVersion) {
    await wipe();
    await seed();
  }
}

// everything gone: the next request finds a new history
async function wipe() {
  for (const k of ["kv", "results", "jobs", "queue", "blobs"]) M[k].clear();
  M.log = [];
  for (const k of ["kv", "results", "jobs", "queue"]) DIRTY[k].clear();
  DIRTY.log = [];
  PICTURES.clear();
  if (DB) {
    const names = ["kv", "results", "jobs", "queue", "blobs", "log"];
    const tx = DB.transaction(names, "readwrite");
    names.forEach(n => tx.objectStore(n).clear());
    await txDone(tx);
  }
}

function kv(key, fallback) { return M.kv.has(key) ? M.kv.get(key) : fallback; }
function setKv(key, value) { M.kv.set(key, value); DIRTY.kv.add(key); }
function put(store, key, value) { M[store].set(key, value); DIRTY[store].add(key); }
function drop(store, key) { M[store].delete(key); DIRTY[store].add(key); }
function addLog(line) { M.log.push(line); DIRTY.log.push(line); }

async function flush() {
  const stores = ["kv", "results", "jobs", "queue"];
  if (!DB) { stores.forEach(s => DIRTY[s].clear()); DIRTY.log = []; return; }
  if (!stores.some(s => DIRTY[s].size) && !DIRTY.log.length) return;
  const tx = DB.transaction([...stores, "log"], "readwrite");
  for (const s of stores) {
    const os = tx.objectStore(s);
    for (const k of DIRTY[s]) {
      const v = M[s].get(k);
      if (v === undefined) os.delete(k); else os.put(v, k);
    }
    DIRTY[s].clear();
  }
  const log = tx.objectStore("log");
  DIRTY.log.forEach(line => log.add(line));
  DIRTY.log = [];
  await txDone(tx);
}

// the pictures of an image uploaded here: ArrayBuffers by "<result id>/<file name>"
async function putBlob(key, buf) {
  M.blobs.set(key, buf);
  if (DB) { const tx = DB.transaction("blobs", "readwrite"); tx.objectStore("blobs").put(buf, key); await txDone(tx); trimBlobs(); }
}
function trimBlobs() {   // with IndexedDB, memory keeps a few of them only: they are large
  while (DB && M.blobs.size > 12) M.blobs.delete(M.blobs.keys().next().value);
}
async function getBlob(key) {
  if (M.blobs.has(key)) return M.blobs.get(key);
  if (!DB) return null;
  const buf = await reqResult(DB.transaction("blobs", "readonly").objectStore("blobs").get(key));
  if (buf) { M.blobs.set(key, buf); trimBlobs(); }
  return buf || null;
}

// ---- 30_images.js ----
/* The pictures. The samples' pictures are made at build time, as the product makes them (samples/<key>/). An image
uploaded here that is not a sample is read here: TIFF by the reader below (8 and 16-bit grey, 8-bit colour; strips or
tiles; no compression, LZW, Deflate or PackBits; with or without the horizontal predictor), anything else by the
browser. report.png, thumb.jpg, crop.png, full.png and the thumbnails are drawn when a page first asks for them. */

const MAX_PIXELS = 60e6;          // the browser's memory, not the product's limit
const IMAGE_ERROR = "cannot identify image file";
const sampleUrl = (key, name) => BASE + "samples/" + key + "/" + name + "?v=" + BUILD;

async function gzip(bytes) {
  return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
}
async function inflate(bytes) {   // zlib, as TIFF's Deflate has it
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
}

// ---------- TIFF ----------
const TIFF_TYPE_SIZE = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8};
const TIFF_TAGS = new Set([256, 257, 258, 259, 262, 273, 277, 278, 279, 284, 317, 322, 323, 324, 325, 338, 339]);

function lzwDecode(src, size) {
  const out = new Uint8Array(size);
  const prefix = new Int32Array(4096), suffix = new Uint8Array(4096), len = new Uint16Array(4096), first = new Uint8Array(4096);
  for (let i = 0; i < 256; i++) { prefix[i] = -1; suffix[i] = i; len[i] = 1; first[i] = i; }
  let next = 258, width = 9, prev = -1, bit = 0, op = 0;
  const bits = src.length * 8;
  const read = () => {
    if (bit + width > bits) return 257;
    const i = bit >> 3, v = ((src[i] << 16) | ((src[i + 1] | 0) << 8) | (src[i + 2] | 0)) >>> 0;
    const code = (v >>> (24 - (bit & 7) - width)) & ((1 << width) - 1);
    bit += width;
    return code;
  };
  const write = code => {
    const n = len[code];
    let c = code;
    for (let k = n - 1; k >= 0; k--) { if (op + k < size) out[op + k] = suffix[c]; c = prefix[c]; }
    op += n;
  };
  const add = (p, ch) => {
    if (next >= 4096) return;
    prefix[next] = p; suffix[next] = ch; len[next] = len[p] + 1; first[next] = first[p]; next++;
    if (next === 511) width = 10; else if (next === 1023) width = 11; else if (next === 2047) width = 12;
  };
  while (op < size) {
    let code = read();
    if (code === 257) break;
    if (code === 256) {
      next = 258; width = 9;
      code = read();
      if (code === 257) break;
      write(code); prev = code;
      continue;
    }
    if (code < next) {
      write(code);
      if (prev >= 0) add(prev, first[code]);
    } else if (code === next && prev >= 0) {
      add(prev, first[prev]);
      write(code);
    } else {
      throw new Error(IMAGE_ERROR);
    }
    prev = code;
  }
  return out;
}

function packbits(src, size) {
  const out = new Uint8Array(size);
  let i = 0, o = 0;
  while (i < src.length && o < size) {
    const n = (src[i++] << 24) >> 24;
    if (n >= 0) { out.set(src.subarray(i, i + n + 1), o); i += n + 1; o += n + 1; }
    else if (n !== -128) { out.fill(src[i++], o, Math.min(size, o + 1 - n)); o += 1 - n; }
  }
  return out;
}

async function decodeTiff(buf) {
  const dv = new DataView(buf), b = new Uint8Array(buf);
  const le = b[0] === 0x49;
  const u16 = o => dv.getUint16(o, le), u32 = o => dv.getUint32(o, le);
  if (u16(2) !== 42) throw new Error(IMAGE_ERROR);       // BigTIFF is not read here
  const ifd = u32(4), n = u16(ifd), tags = {};
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + 12 * i, tag = u16(e);
    if (!TIFF_TAGS.has(tag)) continue;
    const type = u16(e + 2), count = u32(e + 4), size = TIFF_TYPE_SIZE[type] || 1;
    const at = size * count <= 4 ? e + 8 : u32(e + 8), vals = [];
    for (let k = 0; k < count; k++) {
      const o = at + k * size;
      vals.push(type === 3 ? u16(o) : type === 4 ? u32(o) : type === 8 ? dv.getInt16(o, le) : type === 9 ? dv.getInt32(o, le)
        : type === 11 ? dv.getFloat32(o, le) : type === 12 ? dv.getFloat64(o, le) : type === 16 ? Number(dv.getBigUint64(o, le))
        : type === 5 ? u32(o) / (u32(o + 4) || 1) : dv.getUint8(o));
    }
    tags[tag] = vals;
  }
  const one = (tag, d) => (tags[tag] ? tags[tag][0] : d);
  const W = one(256, 0), H = one(257, 0), spp = one(277, 1), bps = one(258, 1), comp = one(259, 1);
  const photo = one(262, spp >= 3 ? 2 : 1), planar = one(284, 1), pred = one(317, 1), fmt = one(339, 1);
  if (!W || !H || W * H > MAX_PIXELS) throw new Error(IMAGE_ERROR);
  const gray = spp === 1 && (photo === 0 || photo === 1), rgb = photo === 2 && (spp === 3 || spp === 4) && planar === 1;
  const okBits = gray ? [1, 8, 16, 32].includes(bps) && (bps !== 32 || fmt === 3) : rgb && (bps === 8 || bps === 16);
  if (!okBits || ![1, 5, 8, 32946, 32773].includes(comp) || ![1, 2].includes(pred) || (pred === 2 && bps < 8)) throw new Error(IMAGE_ERROR);
  const bytesPer = bps >> 3, tiled = !!tags[322];
  const tw = tiled ? one(322, 0) : W, th = tiled ? one(323, 0) : one(278, H);
  const offsets = tiled ? tags[324] : tags[273], counts = tiled ? tags[325] : tags[279];
  if (!offsets || !counts || !tw || !th) throw new Error(IMAGE_ERROR);
  const rowBytes = bps === 1 ? Math.ceil(tw / 8) : tw * spp * bytesPer;
  const across = tiled ? Math.ceil(W / tw) : 1;
  // the raster: one sample after another, in the file's byte order
  const raster = new Uint8Array(bps === 1 ? Math.ceil(W / 8) * H : W * H * spp * bytesPer);
  const outRow = bps === 1 ? Math.ceil(W / 8) : W * spp * bytesPer;
  for (let s = 0; s < offsets.length; s++) {
    const rows = tiled ? th : Math.min(th, H - s * th);
    if (rows <= 0) break;
    const want = rows * rowBytes, src = b.subarray(offsets[s], offsets[s] + counts[s]);
    let block = comp === 1 ? src : comp === 5 ? lzwDecode(src, want) : comp === 32773 ? packbits(src, want) : await inflate(src);
    if (block.length < want) { const full = new Uint8Array(want); full.set(block); block = full; }
    if (pred === 2) {
      for (let r = 0; r < rows; r++) {
        const o = r * rowBytes;
        if (bytesPer === 1) {
          for (let i = spp; i < tw * spp; i++) block[o + i] = (block[o + i] + block[o + i - spp]) & 255;
        } else {
          const bd = new DataView(block.buffer, block.byteOffset + o, tw * spp * 2);
          for (let i = spp; i < tw * spp; i++) bd.setUint16(2 * i, (bd.getUint16(2 * i, le) + bd.getUint16(2 * (i - spp), le)) & 0xffff, le);
        }
      }
    }
    const x0 = tiled ? (s % across) * tw : 0, y0 = tiled ? Math.floor(s / across) * th : s * th;
    const copyRows = Math.min(rows, H - y0), copyBytes = bps === 1 ? Math.ceil(Math.min(tw, W - x0) / 8)
      : Math.min(tw, W - x0) * spp * bytesPer;
    const xb = bps === 1 ? x0 / 8 : x0 * spp * bytesPer;
    for (let r = 0; r < copyRows; r++) raster.set(block.subarray(r * rowBytes, r * rowBytes + copyBytes), (y0 + r) * outRow + xb);
  }
  const rd = new DataView(raster.buffer);
  const info = {format: "TIFF", size: [W, H]};
  const rgba = new Uint8ClampedArray(W * H * 4);
  let raw16 = null;
  if (gray && bps === 16) {
    raw16 = new Uint16Array(W * H);
    let max = 0;
    for (let i = 0; i < W * H; i++) { const v = rd.getUint16(2 * i, le); raw16[i] = v; if (v > max) max = v; }
    info.mode = le ? "I;16" : "I;16B";
    for (let i = 0; i < W * H; i++) {
      const v = max > 255 ? Math.round(raw16[i] / 257) : Math.min(255, raw16[i]);
      rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = v; rgba[4 * i + 3] = 255;
    }
    if (max <= 255) raw16 = null;          // a 16-bit file of 8-bit values: no 16-bit view (as image16.pixels16)
  } else if (gray && bps === 32) {
    const a = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) a[i] = rd.getFloat32(4 * i, le);
    const sorted = Float32Array.from(a).sort(), q = p => sorted[Math.min(sorted.length - 1, Math.round(p * (sorted.length - 1)))];
    const lo = q(0.001), hi = q(0.999), k = 255 / Math.max(hi - lo, 1e-6);
    info.mode = "F";
    for (let i = 0; i < W * H; i++) { const v = Math.max(0, Math.min(255, Math.floor((a[i] - lo) * k))); rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = v; rgba[4 * i + 3] = 255; }
  } else if (gray) {
    info.mode = bps === 1 ? "1" : "L";
    const invert = photo === 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let v = bps === 1 ? ((raster[y * outRow + (x >> 3)] >> (7 - (x & 7))) & 1) * 255 : raster[i];
      if (invert) v = 255 - v;
      rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = v; rgba[4 * i + 3] = 255;
    }
  } else {
    info.mode = spp === 4 ? "RGBA" : "RGB";
    for (let i = 0; i < W * H; i++) {
      for (let c = 0; c < 3; c++) rgba[4 * i + c] = bps === 8 ? raster[i * spp + c] : rd.getUint16(2 * (i * spp + c), le) >> 8;
      rgba[4 * i + 3] = 255;
    }
  }
  return {W, H, info, rgba, raw16};
}

// ---------- PNG, JPEG and what else the browser reads ----------
function modeOf(b) {   // the mode PIL gives the file, from its header
  if (b[0] === 0x89 && b[1] === 0x50) {
    const depth = b[24], type = b[25];
    return {format: "PNG", mode: type === 0 ? (depth === 16 ? "I;16" : depth === 1 ? "1" : "L") : type === 2 ? "RGB" : type === 3 ? "P" : type === 4 ? "LA" : "RGBA"};
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
        const comps = b[i + 9];
        return {format: "JPEG", mode: comps === 1 ? "L" : comps === 4 ? "CMYK" : "RGB"};
      }
      i += 2 + ((b[i + 2] << 8) | b[i + 3]);
    }
    return {format: "JPEG", mode: "RGB"};
  }
  if (b[0] === 0x47 && b[1] === 0x49) return {format: "GIF", mode: "P"};
  if (b[0] === 0x42 && b[1] === 0x4d) return {format: "BMP", mode: "RGB"};
  if (b[8] === 0x57 && b[9] === 0x45) return {format: "WEBP", mode: "RGB"};
  return {format: null, mode: "RGB"};
}

async function decodeOther(buf) {
  let bmp = null;
  for (const opts of [{colorSpaceConversion: "none", premultiplyAlpha: "none"}, undefined]) {   // the values as stored
    try { bmp = await createImageBitmap(new Blob([buf]), opts); break; } catch (e) { bmp = null; }
  }
  if (!bmp) throw new Error(IMAGE_ERROR);
  const W = bmp.width, H = bmp.height;
  if (!W || !H || W * H > MAX_PIXELS) throw new Error(IMAGE_ERROR);
  const cv = new OffscreenCanvas(W, H), c = cv.getContext("2d");
  c.drawImage(bmp, 0, 0);
  const rgba = c.getImageData(0, 0, W, H).data;
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  return {W, H, info: {...modeOf(new Uint8Array(buf, 0, Math.min(buf.byteLength, 65536))), size: [W, H]}, rgba, raw16: null};
}

// An uploaded file that is no sample: its size, PIL's description of it, and its pictures (view.jpg, full.png and,
// for a 16-bit grey scan, view16.bin), kept under the result id. Throws for a file that is not an image.
async function readUnknown(rid, buf) {
  const b = new Uint8Array(buf, 0, Math.min(8, buf.byteLength));
  const tiff = (b[0] === 0x49 && b[1] === 0x49 && b[2] === 42) || (b[0] === 0x4d && b[1] === 0x4d && b[3] === 42);
  const pic = tiff ? await decodeTiff(buf) : await decodeOther(buf);
  const {W, H, rgba} = pic;
  const full = new OffscreenCanvas(W, H);
  full.getContext("2d").putImageData(new ImageData(rgba, W, H), 0, 0);
  const gray = new Uint8ClampedArray(W * H * 4);      // img.convert("L"): ITU-R 601-2 luma, as PIL rounds it
  for (let i = 0; i < W * H; i++) {
    const v = (rgba[4 * i] * 19595 + rgba[4 * i + 1] * 38470 + rgba[4 * i + 2] * 7471 + 0x8000) >> 16;
    gray[4 * i] = gray[4 * i + 1] = gray[4 * i + 2] = v; gray[4 * i + 3] = 255;
  }
  const view = new OffscreenCanvas(W, H);
  view.getContext("2d").putImageData(new ImageData(gray, W, H), 0, 0);
  await putBlob(rid + "/view.jpg", await (await view.convertToBlob({type: "image/jpeg", quality: 0.9})).arrayBuffer());
  await putBlob(rid + "/full.png", await (await full.convertToBlob({type: "image/png"})).arrayBuffer());
  if (pic.raw16) await putBlob(rid + "/view16.bin", await encodeView16(pic.raw16, W, H));
  return {W, H, info: pic.info, has16: !!pic.raw16};
}

// image16.encode: gzip of "HE16", width, height (uint32 LE), then each row as differences to its left neighbour
async function encodeView16(raw, W, H) {
  const out = new Uint8Array(12 + 2 * W * H);
  out.set([0x48, 0x45, 0x31, 0x36]);
  const dv = new DataView(out.buffer);
  dv.setUint32(4, W, true); dv.setUint32(8, H, true);
  for (let y = 0; y < H; y++) {
    let prev = 0;
    for (let x = 0, o = y * W; x < W; x++, o++) { const v = raw[o]; dv.setUint16(12 + 2 * o, (v - prev) & 0xffff, true); prev = v; }
  }
  return gzip(out);
}

// ---------- drawing ----------
const PICTURES = new Map();       // drawn pictures, by "<result id>/<version>/<name>" (a few: they are large)
function keepPicture(key, value) {
  PICTURES.set(key, value);
  while (PICTURES.size > 24) PICTURES.delete(PICTURES.keys().next().value);
  return value;
}

let FULL = {key: "", canvas: null};
// The 8-bit picture of a scan (the product's full.png) on a canvas
async function fullCanvas(rec) {
  const key = rec.id + "/" + (rec.sample || "upload");
  if (FULL.key === key) return FULL.canvas;
  let blob;
  if (rec.sample) {
    const r = await fetch(sampleUrl(rec.sample, "view.jpg"));
    if (!r.ok) throw new Error("sample picture: HTTP " + r.status);
    blob = await r.blob();
  } else {
    const buf = await getBlob(rec.id + "/full.png");
    if (!buf) throw new Error("no picture kept for " + rec.id);
    blob = new Blob([buf]);
  }
  const bmp = await createImageBitmap(blob);
  const cv = new OffscreenCanvas(bmp.width, bmp.height);
  cv.getContext("2d").drawImage(bmp, 0, 0);
  FULL = {key, canvas: cv};
  return cv;
}

async function encodeCanvas(cv, type, quality) {
  return (await cv.convertToBlob(quality == null ? {type} : {type, quality})).arrayBuffer();
}
// PIL's thumbnail: as large as fits into side x side, never larger than it is
function fitted(src, side) {
  const k = Math.min(1, side / src.width, side / src.height);
  const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
  const cv = new OffscreenCanvas(w, h), c = cv.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(src, 0, 0, w, h);
  return cv;
}

const SEV_RGB = {critical: [229, 57, 53], high: [251, 140, 0], medium: [253, 216, 53], low: [30, 136, 229]};
const CONTAINER_RGB = [0, 188, 212];
const BG = [24, 27, 34], CARD = [31, 35, 43], INK = [236, 239, 241], MUTED = [150, 160, 170];
const BADGE = {high: ["HIGH", [251, 140, 0]], critical: ["CRITICAL", [229, 57, 53]], medium: ["MEDIUM", [253, 216, 53]], clear: ["CLEAR", [67, 160, 71]]};
const OUT_W = 1800;
const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`;
const darkText = a => 0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2] > 160;
const font = (size, bold) => (bold ? "bold " : "") + size + "px 'DejaVu Sans', Verdana, Arial, sans-serif";

function text(c, s, x, y, size, color, bold) { c.font = font(size, bold); c.fillStyle = rgb(color); c.textBaseline = "top"; c.fillText(s, x, y); }
function measure(c, s, size, bold) { c.font = font(size, bold); return c.measureText(s).width; }
function box(c, x0, y0, x1, y1, color, width) {   // PIL's outline: drawn inside the box
  c.strokeStyle = rgb(color); c.lineWidth = width;
  c.strokeRect(x0 + width / 2, y0 + width / 2, Math.max(0, x1 - x0 - width), Math.max(0, y1 - y0 - width));
}
function fill(c, x0, y0, x1, y1, color) { c.fillStyle = rgb(color); c.fillRect(x0, y0, x1 - x0, y1 - y0); }

function wrap(c, s, size, width, lines) {
  const words = (s || "").split(/\s+/).filter(Boolean), out = [];
  let line = "";
  for (const w of words) {
    const test = (line + " " + w).trim();
    if (measure(c, test, size) <= width) { line = test; continue; }
    out.push(line); line = w;
    if (out.length === lines) break;
  }
  if (out.length < lines && line) out.push(line);
  if (out.length === lines && out.join(" ") !== words.join(" ")) {
    let last = out[lines - 1];
    while (last && measure(c, last + "…", size) > width) last = last.slice(0, -1);
    out[lines - 1] = last.trimEnd() + "…";
  }
  return out.filter(Boolean);
}

function header(c, title, sub, badge) {
  text(c, title, 16, 10, 34, INK, true);
  text(c, sub, 16, 56, 18, MUTED);
  if (!badge) return;
  const [word, color] = badge, w = measure(c, word, 24, true), x1 = OUT_W - 16;
  c.fillStyle = rgb(color);
  c.beginPath();
  if (c.roundRect) c.roundRect(x1 - w - 36, 18, w + 36, 48, 8); else c.rect(x1 - w - 36, 18, w + 36, 48);
  c.fill();
  text(c, word, x1 - w - 18, 28, 24, darkText(color) ? [20, 20, 20] : [255, 255, 255], true);
}

// imitation.render_report: the header with the result, the scan with the analysed region and the finding boxes, a
// card for each finding, the cargo and the legend
function drawReport(full, pic) {
  const k = OUT_W / full.width, scanH = Math.max(1, Math.round(full.height * k));
  const head = 96, cols = 5, gap = 12, cardH = 320, cardW = Math.floor((OUT_W - 24 - (cols - 1) * gap) / cols);
  const findings = pic.findings || [], rows = Math.ceil(findings.length / cols), cardsH = rows * (cardH + gap), cargoH = 240;
  const cv = new OffscreenCanvas(OUT_W, head + scanH + gap + cardsH + cargoH), c = cv.getContext("2d");
  c.imageSmoothingQuality = "high";
  fill(c, 0, 0, OUT_W, cv.height, [17, 19, 24]);
  fill(c, 0, 0, OUT_W, head, BG);
  const n = findings.length, [word, color] = BADGE[pic.risk] || [String(pic.risk).toUpperCase(), [120, 130, 140]];
  header(c, pic.title + "  ·  cargo analysis", pic.sub, [n ? `${word}  ·  ${n} finding${n !== 1 ? "s" : ""}` : word, color]);
  c.drawImage(full, 0, head, OUT_W, scanH);
  if (pic.region) { const [x0, y0, x1, y1] = pic.region.map(v => v * k); box(c, x0, y0 + head, x1, y1 + head, CONTAINER_RGB, 2); }
  for (const f of findings) {
    const col = SEV_RGB[f.severity] || SEV_RGB.medium, [x0, y0, x1, y1] = f.bbox_full.map(v => v * k);
    box(c, x0, y0 + head, x1, y1 + head, col, 3);
    const tag = `${f.id} ${f.label} ${Math.round(100 * f.confidence)}%`, tw = measure(c, tag, 16), ty = Math.max(head, y0 + head - 24);
    fill(c, x0 - 1, ty, x0 + tw + 8, ty + 22, col);
    text(c, tag, x0 + 4, ty + 2, 16, darkText(col) ? [20, 20, 20] : [255, 255, 255]);
  }
  let y = head + scanH + gap;
  findings.forEach((f, i) => {
    const cx = 12 + (i % cols) * (cardW + gap), cy = y + Math.floor(i / cols) * (cardH + gap);
    const col = SEV_RGB[f.severity] || SEV_RGB.medium;
    fill(c, cx, cy, cx + cardW, cy + cardH, CARD);
    const [bx0, by0, bx1, by1] = f.bbox_full, side = 2 * Math.max(bx1 - bx0, by1 - by0);
    const mx = (bx0 + bx1) / 2, my = (by0 + by1) / 2, sx = Math.round(mx - side / 2), sy = Math.round(my - side / 2);
    const ix = cx + Math.floor((cardW - 210) / 2), q = 210 / side;
    fill(c, ix, cy + 8, ix + 210, cy + 218, [0, 0, 0]);                 // PIL's crop is black outside the scan
    c.drawImage(full, sx, sy, side, side, ix, cy + 8, 210, 210);
    box(c, ix + (bx0 - sx) * q, cy + 8 + (by0 - sy) * q, ix + (bx1 - sx) * q, cy + 8 + (by1 - sy) * q, col, 2);
    c.fillStyle = rgb(col); c.beginPath(); c.arc(cx + 21, cy + 21, 13, 0, 2 * Math.PI); c.fill();
    const num = String(f.id);
    text(c, num, cx + 21 - measure(c, num, 16, true) / 2, cy + 11, 16, darkText(col) ? [20, 20, 20] : [255, 255, 255], true);
    text(c, f.label, cx + 8, cy + 224, 19, col, true);
    text(c, `${f.category} · ${f.severity} · ${Math.round(100 * f.confidence)}%`, cx + 8, cy + 248, 14, MUTED);
    wrap(c, `${f.what || ""} — ${f.why || ""}`, 14, cardW - 16, 3).forEach((line, j) => text(c, line, cx + 8, cy + 268 + 17 * j, 14, INK));
  });
  y = head + scanH + gap + cardsH;
  fill(c, 12, y, OUT_W - 12, y + cargoH - 12, CARD);
  text(c, "CARGO", 26, y + 12, 19, CONTAINER_RGB, true);
  const cargo = pic.cargo || {};
  const lines = [["goods", "Goods"], ["packing", "Packing"], ["arrangement", "Arrangement"], ["fill", "Fill"], ["uniform", "Uniform"]]
    .filter(([key]) => key in cargo).map(([key, label]) => `${label}: ${typeof cargo[key] === "boolean" ? (cargo[key] ? "yes" : "no") : cargo[key]}`);
  (lines.length ? lines : ["—"]).forEach((line, j) => text(c, line, 28, y + 44 + 22 * j, 16, INK));
  const ly = y + cargoH - 44;
  let lx = 28;
  text(c, "severity:", lx, ly, 14, MUTED);
  lx += 76;
  for (const [name, color] of Object.entries(SEV_RGB)) {
    fill(c, lx, ly + 3, lx + 12, ly + 15, color);
    text(c, name, lx + 18, ly, 14, INK);
    lx += 18 + measure(c, name, 14) + 26;
  }
  lx += 12;
  box(c, lx, ly + 3, lx + 12, ly + 15, CONTAINER_RGB, 2);
  text(c, "container", lx + 18, ly, 14, INK);
  return cv;
}

// imitation.render_no_container: the scan under a line that says it was not analysed
function drawNoContainer(full, pic) {
  const rep = fitted(full, 1800), bar = 96;
  const cv = new OffscreenCanvas(rep.width, rep.height + bar), c = cv.getContext("2d");
  fill(c, 0, 0, cv.width, cv.height, BG);
  c.drawImage(rep, 0, bar);
  text(c, pic.title + "  ·  NO CONTAINER  ·  not analysed", 16, 12, 30, INK, true);
  text(c, pic.text, 16, 58, 20, [176, 190, 197]);
  return cv;
}

// A picture of one version of a result: report.png, thumb.jpg, crop.png. Drawn once, then kept for a while.
async function versionPicture(rec, index, name) {
  const key = rec.id + "/" + index + "/" + name;
  if (PICTURES.has(key)) return PICTURES.get(key);
  const v = rec.versions[index], full = await fullCanvas(rec);
  if (name === "crop.png") {
    const [x0, y0, x1, y1] = v.pic.region, cv = new OffscreenCanvas(Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    cv.getContext("2d").drawImage(full, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    return keepPicture(key, await encodeCanvas(cv, "image/png"));
  }
  const report = v.pic.kind === "report" ? drawReport(full, v.pic) : drawNoContainer(full, v.pic);
  const png = keepPicture(rec.id + "/" + index + "/report.png", await encodeCanvas(report, "image/png"));
  const thumb = keepPicture(rec.id + "/" + index + "/thumb.jpg", await encodeCanvas(fitted(report, 560), "image/jpeg", 0.82));
  return name === "thumb.jpg" ? thumb : png;
}

// full.png and scan_thumb.jpg of a result: the same for every version
async function scanPicture(rec, name) {
  const key = rec.id + "/scan/" + name;
  if (PICTURES.has(key)) return PICTURES.get(key);
  const full = await fullCanvas(rec);
  if (name === "full.png") return keepPicture(key, await encodeCanvas(full, "image/png"));
  return keepPicture(key, await encodeCanvas(fitted(full, 480), "image/jpeg", 0.8));
}

// ---- 40_review.js ----
/* The operator accounts (operators.py) and the review of a scan (review.py), with the product's rules and texts.
Accounts live in kv "operators"; a review in its result's record (rec.review), the log in the log store. A PIN is
kept as PBKDF2 of it (the product: scrypt, which browsers do not have). */

class Refusal extends Error {           // ReviewError / AccountError: an HTTP status and a plain reason for the page
  constructor(status, reason) { super(reason); this.status = status; this.reason = reason; }
}

// ---------- accounts ----------
const SUPERVISOR = "Supervisor";
const ROLES = ["operator", "supervisor"];
const PIN_MIN = 4, PIN_MAX = 64;
const NAME_RE = /^(?:[\p{L}\p{N}][\p{L}\p{N}_ .'-]{0,38}[\p{L}\p{N}]|[\p{L}\p{N}])$/u;
const fold = s => String(s || "").trim().toLowerCase();

async function pinBits(pin, salt) {
  const key = await crypto.subtle.importKey("raw", TEXT.encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000}, key, 256));
}
async function pinHash(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return "pbkdf2$" + b64(salt) + "$" + b64(await pinBits(pin, salt));
}
async function pinMatches(pin, stored) {
  try {
    const [kind, salt, digest] = String(stored).split("$");
    if (kind !== "pbkdf2") { await pinBits(pin, new Uint8Array(16)); return false; }   // the same time either way
    const got = await pinBits(pin, unb64(salt)), want = unb64(digest);
    let diff = got.length ^ want.length;
    for (let i = 0; i < Math.min(got.length, want.length); i++) diff |= got[i] ^ want[i];
    return diff === 0;
  } catch (e) { return false; }
}

const publicOp = op => ({name: op.name, role: op.role, created: op.created, disabled: op.disabled, last_login: op.last_login});
const operators = () => kv("operators", []);
const findOp = (ops, name) => ops.find(o => o.name.toLowerCase() === fold(name)) || null;
function pinText(pin) {
  const text = pin === null || pin === undefined || pin === false || pin === 0 || pin === "" ? "" : String(pin);
  if (text.length < PIN_MIN || text.length > PIN_MAX) throw new Refusal(400, `a PIN is ${PIN_MIN} to ${PIN_MAX} characters`);
  return text;
}

const LOCKED = Symbol("locked");   // the PIN of an account nobody logs in with (the operators of the history)

async function opAdd(name, pin, role = "operator", at = now()) {
  name = String(name || "").trim().replace(/\s+/g, " ");
  if (!NAME_RE.test(name)) throw new Refusal(400, "a name is 1 to 40 letters, digits, spaces, dots, dashes or apostrophes");
  if (fold(name) === fold(SUPERVISOR)) throw new Refusal(400, `the name ${SUPERVISOR} belongs to the installation PIN`);
  if (!ROLES.includes(role)) throw new Refusal(400, "a role is operator or supervisor");
  const hash = pin === LOCKED ? "none" : await pinHash(pinText(pin));
  const ops = operators();
  if (findOp(ops, name)) throw new Refusal(409, "an operator with this name exists");
  const op = {name, role, pin: hash, created: iso(at), disabled: false, last_login: null};
  setKv("operators", [...ops, op]);
  return publicOp(op);
}

async function opUpdate(name, {pin = null, role = null, disabled = null}) {
  if (!findOp(operators(), name)) throw new Refusal(404, "there is no such operator");
  const hash = pin !== null && pin !== undefined ? await pinHash(pinText(pin)) : null;
  const ops = operators().map(o => ({...o})), op = findOp(ops, name);
  if (!op) throw new Refusal(404, "there is no such operator");
  if (hash) op.pin = hash;
  if (role !== null && role !== undefined) {
    if (!ROLES.includes(role)) throw new Refusal(400, "a role is operator or supervisor");
    op.role = role;
  }
  if (disabled !== null && disabled !== undefined) op.disabled = !!disabled;
  setKv("operators", ops);
  return publicOp(op);
}

async function opCheck(name, pin, at = now()) {
  const op = findOp(operators(), name);
  const right = await pinMatches(pin, op ? op.pin : "none");
  if (!op || op.disabled || !right) return null;
  const ops = operators().map(o => (o.name === op.name ? {...o, last_login: iso(at)} : o));
  setKv("operators", ops);
  return publicOp(findOp(ops, name));
}

// ---------- the review ----------
const VERDICTS = ["threat", "false_alarm"];
const DECISIONS = ["clear", "inspect"];
const MARK_KINDS = ["annotation", "threat", "note"];   // "threat" (an area) and "note" (a pin): marks of earlier versions
const BOX_KINDS = ["annotation", "threat"];             // the marks that say "look here": a reason for Suspect
const SCALE_SOURCES = ["container", "line"];
const SCALE_RANGE = [1e-5, 0.5];                        // metres per pixel; anything outside is a typing error
const TEXT_LIMIT = 2000, MARKS_LIMIT = 200;
const emptyReview = () => ({findings: {}, marks: [], note: null, decision: null, scale: null, updated: null});

function summary(review, findingIds) {
  const r = review || emptyReview(), ids = findingIds.map(String);
  const verdicts = ids.map(i => (r.findings[i] || {}).verdict || null), marks = r.marks || [], d = r.decision;
  const touched = verdicts.some(Boolean) || marks.length || r.note || Object.values(r.findings).some(f => (f || {}).note);
  const boxes = marks.filter(m => BOX_KINDS.includes(m.kind)).length;
  return {state: d ? "decided" : touched ? "in_review" : "new", decision: d ? d.value : null, by: d ? (d.by ?? null) : null,
    at: d ? (d.at ?? null) : null, reviewed: verdicts.filter(Boolean).length, total: ids.length,
    threats: verdicts.filter(v => v === "threat").length, false_alarms: verdicts.filter(v => v === "false_alarm").length,
    annotations: boxes, marks: boxes, notes: marks.filter(m => m.kind === "note").length};   // marks: the name of earlier versions
}

function reviewText(value) {
  const t = String(value === null || value === undefined || value === false || value === 0 ? "" : value).trim();
  if (t.length > TEXT_LIMIT) throw new Refusal(400, `the text is longer than ${TEXT_LIMIT} characters`);
  return t;
}
function reviewNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Refusal(400, "a position must be a number");
  return round1(value);
}

// The scale of a scan as the page sends it: {x, y, source, +length_m, height_m | line_m}, or null to remove it. Metres
// per pixel across and down; the sizes the operator chose are kept beside them.
function reviewScale(value, by, at) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object" || Array.isArray(value)) throw new Refusal(400, "a scale is {x, y, source} or null");
  const [lo, hi] = SCALE_RANGE, out = {}, num = v => typeof v === "number" && Number.isFinite(v);
  for (const key of ["x", "y"]) {
    const v = value[key];
    if (!num(v) || v < lo || v > hi) throw new Refusal(400, `the scale ${key} is metres per pixel, from 1e-05 to 0.5`);
    out[key] = v;
  }
  if (!SCALE_SOURCES.includes(value.source)) throw new Refusal(400, "the scale comes from the container size or from a line");
  out.source = value.source;
  for (const key of ["length_m", "height_m", "line_m"]) {
    const v = value[key];
    if (v === null || v === undefined) continue;
    if (!num(v) || !(v > 0 && v <= 100)) throw new Refusal(400, `${key} is a length in metres`);
    out[key] = Math.round(v * 1000) / 1000;
  }
  return {...out, by, at};
}

function writeLog(by, role, op, fields = {}, at = now()) {
  addLog({at: iso(at), by: by ?? null, role: role ?? null, op, ...fields});
}

function loadReview(rec) { return {...emptyReview(), ...(rec.review || {})}; }

function finishedResult(rid, at) {
  const rec = M.results.get(rid), v = rec && !rec.deleted ? visibleVersion(rec, at) : null;
  if (!v) throw new Refusal(404, "there is no finished analysis of this scan");
  return {rec, res: v.result};
}

function reviewView(rid, at = now()) {
  const {rec, res} = finishedResult(rid, at), r = loadReview(rec);
  return {...r, summary: summary(r, (res.findings || []).map(f => f.id))};
}

// One change from the page (Review.apply); returns the review as reviewView does. user: {name, role}.
function reviewApply(rid, change, user, at = now()) {
  if (!change || typeof change !== "object" || Array.isArray(change)) throw new Refusal(400, "a change is a JSON object");
  const op = change.op, by = (user || {}).name ?? null, supervisor = !user || user.role === "supervisor";
  if (jobBusy(rid, at)) throw new Refusal(409, "this scan is still being analysed");
  const {rec, res} = finishedResult(rid, at);
  const ids = (res.findings || []).map(f => String(f.id));
  const size = res.full_size || (res.input || {}).size || [1e6, 1e6];
  const r = JSON.parse(JSON.stringify(loadReview(rec))), stampAt = iso(at);
  let entry = {};
  const fid = () => String(change.finding);
  const fidNum = f => (/^\d+$/.test(f) ? parseInt(f, 10) : f);
  if (r.decision && op !== "reopen" && op !== "scale") throw new Refusal(409, "this scan has a decision; reopen it to change the review");
  if (op === "verdict") {
    const f = fid();
    if (!ids.includes(f)) throw new Refusal(400, "there is no such finding");
    const value = change.value ?? null;
    if (value !== null && !VERDICTS.includes(value)) throw new Refusal(400, "a verdict is threat, false_alarm or null");
    r.findings[f] = {...(r.findings[f] || {}), verdict: value, by, at: stampAt};
    entry = {finding: fidNum(f), value};
  } else if (op === "finding_note") {
    const f = fid();
    if (!ids.includes(f)) throw new Refusal(400, "there is no such finding");
    const note = reviewText(change.text);
    r.findings[f] = {verdict: null, ...(r.findings[f] || {}), note, note_by: by, note_at: stampAt};
    entry = {finding: fidNum(f), text: note};
  } else if (op === "mark_add") {
    const kind = change.kind;
    if (!MARK_KINDS.includes(kind)) throw new Refusal(400, "a mark is an annotation, a threat area or a note");
    if (r.marks.length >= MARKS_LIMIT) throw new Refusal(400, `a scan holds at most ${MARKS_LIMIT} marks`);
    const mark = {id: "m" + (1 + Math.max(0, ...r.marks.map(m => parseInt(m.id.slice(1), 10)))), kind, box: null, point: null,
      text: reviewText(change.text), by, at: stampAt};
    if (change.box !== null && change.box !== undefined) {
      const b = change.box;
      if (!Array.isArray(b) || b.length !== 4) throw new Refusal(400, "an area is [x1, y1, x2, y2]");
      let [x1, y1, x2, y2] = b.map(reviewNumber);
      [x1, x2, y1, y2] = [Math.min(x1, x2), Math.max(x1, x2), Math.min(y1, y2), Math.max(y1, y2)];
      if (x2 - x1 < 2 || y2 - y1 < 2 || x1 < 0 || y1 < 0 || x2 > size[0] || y2 > size[1]) throw new Refusal(400, "the area is outside the scan or too small");
      mark.box = [x1, y1, x2, y2];
    } else if (change.point !== null && change.point !== undefined) {
      const p = change.point;
      if (!Array.isArray(p) || p.length !== 2) throw new Refusal(400, "a point is [x, y]");
      const [x, y] = p.map(reviewNumber);
      if (!(x >= 0 && x <= size[0] && y >= 0 && y <= size[1])) throw new Refusal(400, "the point is outside the scan");
      mark.point = [x, y];
    } else {
      throw new Refusal(400, "a mark needs an area or a point");
    }
    if (kind === "annotation" && mark.box === null) throw new Refusal(400, "an annotation is a box: [x1, y1, x2, y2]");
    if (kind === "note" && !mark.text) throw new Refusal(400, "a note needs a text");
    r.marks.push(mark);
    entry = {mark: mark.id, kind, box: mark.box, point: mark.point, text: mark.text};
  } else if (op === "mark_edit" || op === "mark_remove") {
    const mid = change.mark, mark = r.marks.find(m => m.id === mid);
    if (!mark) throw new Refusal(404, "there is no such mark");
    if (op === "mark_remove") {
      r.marks = r.marks.filter(m => m !== mark);
      entry = {mark: mid, kind: mark.kind ?? null, text: mark.text ?? null};
    } else {
      const t = reviewText(change.text);
      if (mark.kind === "note" && !t) throw new Refusal(400, "a note needs a text");
      Object.assign(mark, {text: t, edited_by: by, edited_at: stampAt});
      entry = {mark: mid, text: t};
    }
  } else if (op === "scan_note") {
    const t = reviewText(change.text);
    r.note = t ? {text: t, by, at: stampAt} : null;
    entry = {text: t};
  } else if (op === "decide") {
    const value = change.value;
    if (!DECISIONS.includes(value)) throw new Refusal(400, "a decision is clear or inspect");
    const left = ids.filter(i => !(r.findings[i] || {}).verdict);
    if (left.length) throw new Refusal(409, `${left.length} finding${left.length > 1 ? "s" : ""} without a verdict`);
    const threats = ids.filter(i => (r.findings[i] || {}).verdict === "threat").length;
    const boxes = r.marks.filter(m => BOX_KINDS.includes(m.kind)).length;
    if (value === "clear" && threats) throw new Refusal(409, "a scan with a finding marked as a threat cannot be cleared");
    if (value === "inspect" && !threats && !boxes) throw new Refusal(409, "Suspect needs a finding marked as a threat or an annotation");
    r.decision = {value, by, at: stampAt};
    entry = {value};
  } else if (op === "reopen") {
    if (!r.decision) throw new Refusal(409, "this scan has no decision");
    if (!supervisor) throw new Refusal(403, "only a supervisor can reopen a decided scan");
    entry = {was: r.decision.value, decided_by: r.decision.by ?? null};
    r.decision = null;
  } else if (op === "scale") {     // not part of the review: a supervisor may set it on a decided scan too
    if (!supervisor) throw new Refusal(403, "only a supervisor sets the scale of a scan");
    r.scale = reviewScale(change.value, by, stampAt);
    const {by: _b, at: _a, ...kept} = r.scale || {};
    entry = r.scale ? kept : {removed: true};
  } else {
    throw new Refusal(400, "unknown change");
  }
  r.updated = stampAt;
  put("results", rid, {...rec, review: r});
  writeLog(by, (user || {}).role, op, {scan: rid, file: res.file ?? null, ...entry}, at);
  return {...r, summary: summary(r, ids)};
}

function readLog({limit = 500, by = null, scan = null, op = null} = {}) {
  const out = [];
  for (let i = M.log.length - 1; i >= 0 && out.length < limit; i--) {
    const e = M.log[i];
    if ((by === null || e.by === by) && (scan === null || e.scan === scan) && (op === null || e.op === op)) out.push(e);
  }
  return out;
}

// results without a decision, oldest first (result ids start with the time of the analysis)
function reviewQueue(at = now()) {
  const out = [];
  for (const rid of [...M.results.keys()].sort()) {
    const rec = M.results.get(rid);
    if (rec.deleted || !visibleVersion(rec, at) || jobBusy(rid, at)) continue;
    if (!(rec.review && rec.review.decision)) out.push(rid);
  }
  return out;
}
// later: the scans the operator left for later on the Scan screen; they come after the others, left counts them all
function nextAfter(current, later = new Set(), at = now()) {
  const left = reviewQueue(at).filter(rid => rid !== current);
  const first = left.find(rid => !later.has(rid)) ?? (left.length ? left[0] : null);
  return {id: first, left: left.length};
}

// ---- 50_analysis.js ----
/* The analysis, imitated (demo_service.run_job), the scanner (the product's receiver, fed by the demo) and the
history made at the first start (seed).

An analysis is worked out whole when it starts: every event with its time (seconds after the start), the result files
and what the report picture shows. The event stream sends each event when its time has come, and the result shows
from the time of its last event ("versions" of a result: a scan without a container analysed again gets a second
one). Nothing has to run in the background, so a service worker the browser stopped and started again goes on where
it was. One analysis at a time, as in the product: a scan that finds the engine busy waits ("queued") until the one
before it is done. */

const SOFTWARE = {product: "Cargo screening", version: "demo"};
const CONTAINER_RELEASE = 0.9;            // the container score a scan needs, as in the release
const CONTAINER_RANGE = [0.30, 0.98];     // what a supervisor may set on the Scan screen
const PIXEL_RANGE = [0.05, 50];           // millimetres per pixel, each way: Set scale for every scan
const FINDING_THRESHOLD = 0.9;
const MIN_REGION = 120;                   // the smallest region an operator may select, each way
const ACTIVE_WINDOW = 600;                // s: a page asked for something this recently, so someone has the pages open
const DISK_FREE_GB = 1460.2;
const LICENSE = {state: "valid", customer: "Demo installation", license_id: "DEMO", release: SOFTWARE.version,
  expires_at: 0, days_left: null, hwid: "DEMO-0000-0000-0000", reason: null};
const SEED_OPERATORS = ["M. Haddad", "J. Ortega"];
const FEED_SECONDS = 180, FEED_FIRST = 40, FEED_WAITING = 8, MAX_SCANS = 400, MAX_UPLOAD_MB = 64;

const SAMPLES = CONFIG.samples;
const BY_KEY = new Map(SAMPLES.map(s => [s.key, s]));
const BY_SHA = new Map(SAMPLES.map(s => [s.sha256, s]));
const FEED_SAMPLES = SAMPLES.filter(s => s.role === "feed");

// ---------- what the pages get (customer_view.py) ----------
const STAGE_TEXT = {
  segmentation: "Locating the container",
  no_container: "No container found in this scan",
  operator_region: "Analysing the region selected by the operator",
  queued: "Waiting for the previous scan to finish",
  analysis: "Analysing the cargo",
  grid: "Checking suspicious areas in detail",
  findings: "Describing the findings",
  report: "Preparing the report",
  stopped: "Analysis stopped",
};
const NO_CONTAINER_SUMMARY = "No container was found in this scan, so it was not analysed.";
const ERROR_FAILED = "The analysis of this scan could not be completed.";
const ERROR_IMAGE = "The image could not be read. Supported: 16-bit TIFF, PNG, JPEG.";
const FINDING_KEYS = ["id", "label", "type", "category", "severity", "confidence", "bbox_full", "what", "why"];
const CARGO_KEYS = ["goods", "packing", "arrangement", "fill", "uniform"];
const URL_KEYS = ["report.png", "full.png", "view.jpg", "crop.png", "result.json", "events.json", "view16.bin"];
const SOURCE_KEYS = ["source", "scan_id", "image_name", "received_at", "again_of"];
const REGION_SOURCES = ["container", "frame", "operator"];

function pick(obj, keys) { const o = {}; for (const k of keys) o[k] = obj[k] === undefined ? null : obj[k]; return o; }
const cleanFinding = f => pick(f, FINDING_KEYS);
function cleanCargo(c) {
  const o = {};
  if (c && typeof c === "object") for (const k of CARGO_KEYS) if ((typeof c[k] === "string" || typeof c[k] === "boolean") && c[k] !== "") o[k] = c[k];
  return o;
}
function cleanUrls(u) { const o = {}; if (u && typeof u === "object") for (const k of URL_KEYS) if (k in u) o[k] = u[k]; return o; }
function cleanInput(i) { const o = {}; if (i && typeof i === "object") for (const k of ["mode", "format", "size"]) if (k in i) o[k] = i[k]; return o; }
const cleanContainer = d => (d && typeof d === "object" ? {box: d.box ?? null, score: d.score ?? null} : null);
function cleanPackage(p) {
  if (!p || typeof p !== "object") return null;
  const o = pick(p, [...SOURCE_KEYS, "attempt"]);
  o.manifest = (p.manifest || []).map(m => pick(m, ["name", "size", "text", "truncated"]));
  return o;
}
const thresholdValue = v => (typeof v === "number" ? v : null);
function sourceKeys(obj) { const o = {}; for (const k of SOURCE_KEYS) if (k in obj) o[k] = obj[k]; return o; }

function cleanResult(res) {
  const risk = res.risk || res.overall_risk || null;
  const out = {id: res.id ?? null, file: res.file ?? null, created: res.created ?? null, risk,
    findings: (res.findings || []).map(cleanFinding), overview: {cargo: cleanCargo((res.overview || {}).cargo)},
    container: cleanContainer(res.container), region_px: res.region_px ?? null, full_size: res.full_size ?? null,
    input: cleanInput(res.input), timings: {total_ms: (res.timings || {}).total_ms ?? null}, urls: cleanUrls(res.urls),
    ...sourceKeys(res), package: cleanPackage(res.package), finding_threshold: thresholdValue(res.finding_threshold),
    region_source: REGION_SOURCES.includes(res.region_source) ? res.region_source : null,
    container_threshold: thresholdValue(res.container_threshold), software: {...SOFTWARE}};
  if (risk === "no_container") out.summary = NO_CONTAINER_SUMMARY;
  return out;
}
function cleanMeta(meta) {
  const out = {id: meta.id ?? null, file: meta.file ?? null, created: meta.created ?? null, risk: meta.risk ?? null,
    timings: {total_ms: (meta.timings || {}).total_ms ?? null}, urls: cleanUrls(meta.urls), thumb: meta.thumb ?? null,
    findings: (meta.findings || []).map(f => pick(f, ["n", "grade", "severity", "anomaly_type", "confidence", "type"])),
    ...sourceKeys(meta)};
  if (meta.risk === "no_container") out.summary = NO_CONTAINER_SUMMARY;
  if (meta.error) out.error = true;
  return out;
}

// ---------- the settings of the service ----------
function settings() {
  const s = kv("settings", {}), t = s.container_threshold, px = s.pixel_size;
  return {analyse_without_container: !!s.analyse_without_container, container_threshold: typeof t === "number" ? t : null,
    pixel_size: px && typeof px === "object" && px.x > 0 && px.y > 0 ? {x: px.x, y: px.y} : null};   // millimetres per pixel: the ruler
}
function containerThreshold() { const t = settings().container_threshold; return t === null ? CONTAINER_RELEASE : t; }
function serviceSettings() { return {no_container_analyse: settings().analyse_without_container, container_threshold: containerThreshold()}; }

// ---------- the prepared answers ----------
function inside(b, r) {
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  return r[0] <= cx && cx <= r[2] && r[1] <= cy && cy <= r[3];
}
// (findings, cargo, risk) of a region: the prepared findings whose centre lies in it, numbered from 1
function answer(sample, region) {
  if (!sample) return [[], {}, "clear"];
  const found = [];
  for (const f of sample.findings) {
    if (!inside(f.bbox_full, region)) continue;
    const g = {...f};
    delete g.truth;
    g.id = found.length + 1;
    found.push(g);
  }
  const sev = new Set(found.map(f => f.severity));
  return [found, {...sample.cargo}, sev.has("critical") || sev.has("high") ? "high" : sev.has("medium") ? "medium" : "clear"];
}
function truthOf(sample, region) {
  const out = {};
  let n = 0;
  if (sample) for (const f of sample.findings) if (inside(f.bbox_full, region)) out[++n] = f.truth;
  return out;
}
function cropRegion(W, H, b, margin = 0.01) {
  const mx = Math.trunc(margin * W), my = Math.trunc(margin * H);
  return [Math.max(0, b[0] - mx), Math.max(0, b[1] - my), Math.min(W, b[2] + mx), Math.min(H, b[3] + my)];
}
function analysisSeconds(sample, region, container, W, H) {
  if (sample && container) return Math.max(8, sample.seconds - 1);
  const share = (region[2] - region[0]) * (region[3] - region[1]) / Math.max(1, W * H);
  return Math.min(34, Math.max(8, 6 + 34 * share));
}
function pyRound(x) {   // Python's round(): halves to the even number
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}
function urlsOf(rid, names, has16) {
  const o = {};
  for (const k of names) if (k !== "view16.bin" || has16) o[k] = `/results/${rid}/${k}`;
  return o;
}
function sourceFields(pkg) {
  return pkg ? {source: "scanner", scan_id: pkg.scan_id, image_name: pkg.image_name ?? null, received_at: pkg.received_at ?? null}
    : {source: "upload"};
}

// ---------- one analysis ----------
/* spec: rid, file, t0, pkg (a scan from the scanner), sample (or null: an image the demo has no answer for), size,
   info (the input: mode, format, size), has16, opts {segment, no_container_analyse}, region (the operator's), live
   (false for the history: no waiting for the engine). Returns {events, engine: [start, end] or null, version}. */
function analyse({rid, file, t0, pkg = null, sample = null, size, info, has16, opts, region = null, live = true}) {
  const events = [];
  let t = 0;
  const to = s => { t = Math.max(t, s); };
  const emit = ev => { ev.t = round1(t); ev.seq = events.length; events.push(ev); };
  const [W, H] = size, src = sourceFields(pkg), title = stem(file) || file;
  if (pkg) emit({type: "source", ...cleanPackage(pkg)});
  to(0.3);
  emit({type: "image", url: `/results/${rid}/view.jpg`, full_url: `/results/${rid}/full.png`,
    raw_url: has16 ? `/results/${rid}/view16.bin` : null, size: [W, H], file, input: cleanInput(info)});
  const thr = opts.segment && !region ? containerThreshold() : null;
  let container = null, area;
  if (region) {
    area = [Math.max(0, region[0]), Math.max(0, region[1]), Math.min(W, region[2]), Math.min(H, region[3])];
    if (area[2] - area[0] < MIN_REGION || area[3] - area[1] < MIN_REGION) {
      emit({type: "error", message: ERROR_FAILED});
      return {events, engine: null, version: null};
    }
    to(0.5);
    emit({type: "container", box: [...area], det: null, best_score: null, threshold: null, failed: false, operator: true});
    emit({type: "stage", name: "operator_region", text: STAGE_TEXT.operator_region});
  } else {
    let best = null;
    if (opts.segment) {
      to(0.7);
      emit({type: "stage", name: "segmentation", text: STAGE_TEXT.segmentation});
      const cand = sample ? sample.container : null;
      best = cand ? cand.score : null;
      if (cand && cand.score >= thr) container = {box: [...cand.box], score: cand.score};
    }
    area = container ? cropRegion(W, H, container.box) : [0, 0, W, H];
    to(0.75);
    emit({type: "container", box: [...area], det: container && {...container, box: [...container.box]}, best_score: best,
      threshold: thr, failed: false, operator: false});
    if (opts.segment && !container) {
      if (!opts.no_container_analyse) {      // finish_no_container: nothing analysed, the operator selects the region
        to(1.7);
        const urls = urlsOf(rid, ["report.png", "full.png", "view.jpg", "result.json", "events.json", "view16.bin"], has16);
        const created = iso(t0 + t), timings = {total_ms: Math.trunc(t * 1000)};
        const result = cleanResult({id: rid, file, created, risk: "no_container", findings: [], container: null,
          region_px: null, input: info, container_threshold: thr, timings, urls, ...src, package: pkg});
        const meta = cleanMeta({id: rid, file, created, risk: "no_container", timings, urls,
          thumb: `/results/${rid}/thumb.jpg`, error: null, findings: [], ...src});
        emit({type: "stage", name: "stopped", text: STAGE_TEXT.stopped});
        to(1.9);
        emit({type: "done", risk: "no_container", urls: cleanUrls(urls), seconds: round1(t), summary: NO_CONTAINER_SUMMARY});
        return {events, engine: null, version: {at: t0 + events[events.length - 1].t, result, meta, events,
          pic: {kind: "no_container", title, text: NO_CONTAINER_SUMMARY}}};
      }
      emit({type: "stage", name: "no_container", text: STAGE_TEXT.no_container});
    }
  }
  const [findings, cargo, risk] = answer(sample, area);
  const span = analysisSeconds(sample, area, container, W, H);
  const free = live ? engineFreeAt() : 0;
  if (free > t0 + t) emit({type: "stage", name: "queued", text: STAGE_TEXT.queued});
  const base = Math.max(t, 1.0, free - t0);
  to(base);
  emit({type: "stage", name: "analysis", text: STAGE_TEXT.analysis});
  emit({type: "progress", done: 0, total: 100});
  const gridAt = 0.6 * span, findAt = 0.84 * span, steps = Math.max(10, Math.trunc(findAt / 0.35));
  let shown = 0, gridSent = false;
  for (let i = 1; i <= steps; i++) {
    const x = findAt * i / steps;
    if (x >= gridAt && !gridSent) {
      to(base + gridAt);
      emit({type: "stage", name: "grid", text: STAGE_TEXT.grid});
      gridSent = true;
    }
    const share = x < gridAt ? 59 * x / gridAt : 60 + 22 * (x - gridAt) / (findAt - gridAt);
    to(base + x);
    if (pyRound(share) > shown) {
      shown = pyRound(share);
      emit({type: "progress", done: shown, total: 100});
    }
  }
  emit({type: "stage", name: "findings", text: STAGE_TEXT.findings});
  to(base + span);
  emit({type: "cargo", cargo: cleanCargo(cargo)});
  emit({type: "progress", done: 84, total: 100});
  emit({type: "merged", overall_risk: risk, findings: findings.map(cleanFinding)});
  emit({type: "stage", name: "report", text: STAGE_TEXT.report});
  const engine = [t0 + base, t0 + base + span];
  const seconds = round1(t), created = iso(t0 + t);
  const urls = urlsOf(rid, ["report.png", "full.png", "view.jpg", "crop.png", "result.json", "events.json", "view16.bin"], has16);
  const timings = {total_ms: Math.trunc(seconds * 1000)};
  const result = cleanResult({id: rid, file, created, risk, findings, overview: {cargo}, container, region_px: [...area],
    full_size: [W, H], input: info, timings, urls, ...src, package: pkg, finding_threshold: FINDING_THRESHOLD,
    region_source: region ? "operator" : container ? "container" : "frame", container_threshold: thr});
  const meta = cleanMeta({id: rid, file, created, risk, timings, urls, thumb: `/results/${rid}/thumb.jpg`, error: null, ...src,
    findings: findings.map(f => ({n: f.id, grade: f.category, severity: f.severity, anomaly_type: f.label,
      confidence: f.confidence, type: f.type ?? null}))});
  const pic = {kind: "report", title, sub: `${SOFTWARE.product} ${SOFTWARE.version}  ·  analysed in ${pyRound(seconds)} s`,
    risk, findings, region: [...area], cargo};
  to(t + 0.2);
  emit({type: "done", risk, urls: cleanUrls(urls), seconds});
  // the result shows from the moment its done event is sent (event times are rounded to 0.1 s), never later:
  // a page asks for it as soon as the event arrives
  return {events, engine, version: {at: t0 + events[events.length - 1].t, result, meta, pic, events}};
}

// ---------- results, runs ----------
const samplePicture = s => ({sample: s.key, size: s.size, info: s.input, has16: s.has16});
function newRecord(rid, file, t0, picture) {
  return {id: rid, file, t0, sample: picture.sample || null, size: picture.size || null, input: picture.info || null,
    has16: !!picture.has16, deleted: false, versions: [], failed: null, review: null};
}
function visibleIndex(rec, at = now()) {
  let i = -1;
  rec.versions.forEach((v, k) => { if (v.at <= at) i = k; });
  return i;
}
function visibleVersion(rec, at = now()) { const i = visibleIndex(rec, at); return i >= 0 ? rec.versions[i] : null; }

const jobEnd = job => job.t0 + (job.events.length ? job.events[job.events.length - 1].t : 0);
function jobBusy(rid, at = now()) { const j = M.jobs.get(rid); return !!j && at < jobEnd(j); }
function runningJobs(at = now()) { return [...M.jobs.values()].filter(j => at < jobEnd(j)); }
function engineFreeAt() { let free = 0; for (const j of M.jobs.values()) if (j.engine) free = Math.max(free, j.engine[1]); return free; }
const taken = rid => M.results.has(rid) || M.jobs.has(rid);
function scansKept() { return M.results.size; }

// the registry of runs the pages follow: every running one and the 20 last finished
function registerJob(job, at) {
  put("jobs", job.id, job);
  const finished = [...M.jobs.values()].filter(j => at >= jobEnd(j)).sort((a, b) => a.t0 - b.t0);
  for (const j of finished.slice(0, -20)) drop("jobs", j.id);
}

function makeRid(filename, at) {
  const base = stamp(at) + "-" + (stem(filename).replace(/[^A-Za-z0-9_.-]+/g, "_").slice(0, 60) || "scan");
  let rid = base, n = 1;
  while (taken(rid)) rid = `${base}-${++n}`;
  return rid;
}
function scannerRid(scanId, at) {
  const base = stamp(at) + "-" + scanId.replace(/\.{2,}/g, m => "_".repeat(m.length));
  let rid = base, n = 1;
  while (taken(rid)) rid = `${base}-${++n}`;
  return rid;
}

// Run an analysis of a result's scan: its events, its run in the registry, its new version when it is done
function startAnalysis(rec, {t0, pkg = null, opts, region = null, live = true, register = true}) {
  const out = analyse({rid: rec.id, file: rec.file, t0, pkg, sample: rec.sample ? BY_KEY.get(rec.sample) : null, size: rec.size,
    info: rec.input, has16: rec.has16, opts, region, live});
  const job = {id: rec.id, file: rec.file, t0, events: out.events, engine: out.engine};
  if (register) registerJob(job, t0);
  const next = {...rec, versions: [...rec.versions]};
  if (out.version) next.versions.push(out.version);
  else if (!next.versions.length) next.failed = {at: jobEnd(job), events: out.events};
  put("results", rec.id, next);
  return job;
}

// An image the analysis could not read: the run ends at once with the product's message
function failedRun(rec, {t0, pkg = null, message}) {
  const events = [];
  if (pkg) events.push({type: "source", ...cleanPackage(pkg), t: 0, seq: 0});
  events.push({type: "error", message, t: 0, seq: events.length});
  const job = {id: rec.id, file: rec.file, t0, events, engine: null};
  registerJob(job, t0);
  put("results", rec.id, {...rec, failed: {at: t0, events}});
  return job;
}

// ---------- the scanner ----------
function manifestEntry(name, text) { return {name, size: TEXT.encode(text).length, text, truncated: false}; }
function receiverState() { return kv("receiver", {seq: 0, base: 0}); }
function packageStatus(r, at) { return at < r.started ? "queued" : at < r.finished ? "processing" : "done"; }
function scannerFreeAt() { let f = 0; for (const r of M.queue.values()) f = Math.max(f, r.finished); return f; }
function scannerBusy(at = now()) { for (const r of M.queue.values()) if (at < r.finished) return true; return false; }

// what the Scans and Scan screens show of the scanner's packages (Store.page_view)
function pageView(at = now()) {
  const recs = [...M.queue.values()], status = new Map(recs.map(r => [r, packageStatus(r, at)]));
  const live = recs.filter(r => status.get(r) !== "done")
    .sort((a, b) => (status.get(a) !== "processing") - (status.get(b) !== "processing") || a.seq - b.seq);
  const ahead = r => (status.get(r) !== "queued" ? 0
    : recs.filter(o => status.get(o) === "processing" || (status.get(o) === "queued" && o.seq < r.seq)).length);
  const items = live.map(r => ({scan_id: r.scan_id, status: status.get(r), packages_ahead: ahead(r), received: r.received,
    received_at: r.received_at, started_at: at >= r.started ? utcIso(r.started) : null, finished_at: null,
    result_id: at >= r.started ? r.result_id : null, image_name: r.image_name}));
  const changes = recs.reduce((n, r) => n + 1 + (at >= r.started ? 1 : 0) + (at >= r.finished ? 1 : 0), 0);
  return {version: receiverState().base + changes, items, failed_total: 0};
}

// The scanner sends a sample as a package: the receiver takes it, its analysis starts when the scanner's previous
// package is done (Intake.engine: the result is named by the scan ID, the job gets the screen's default options)
function sendPackage(sample, scanId, at) {
  const rs = receiverState(), imageName = `HE_${scanId}.tif`;
  const manifest = sample.manifest ? [manifestEntry("manifest.txt", sample.manifest)] : [];
  const started = Math.max(at, scannerFreeAt()), rid = scannerRid(scanId, started);
  const pkg = {source: "scanner", scan_id: scanId, image_name: imageName, received_at: utcIso(at), attempt: 1, manifest};
  const rec = newRecord(rid, scanId, started, samplePicture(sample));
  put("results", rid, rec);
  const job = startAnalysis(rec, {t0: started, pkg, opts: {segment: true, no_container_analyse: settings().analyse_without_container}});
  put("queue", scanId, {scan_id: scanId, seq: rs.seq + 1, received: manifest.length ? ["image", "manifest"] : ["image"],
    received_at: utcIso(at), started, finished: jobEnd(job), result_id: rid, image_name: imageName});
  setKv("receiver", {seq: rs.seq + 1, base: rs.base || Math.floor(at * 1000)});
  return {scan_id: scanId, result_id: rid};
}

// ---------- the "scanner" of the demo ----------
/* While someone has the pages open it sends the next feed sample every FEED_SECONDS, one at a time; it pauses while
   FEED_WAITING scans wait for a decision. After the last sample it starts again from the first with new scan IDs.
   It is moved on by the pages' own requests (they ask every few seconds while they are open). */
function feedState() { return kv("feed", {sent: 0, next_at: 0, idle: true, last_seen: 0}); }

function sendFeed(f, at) {
  const n = f.sent, sample = FEED_SAMPLES[n % FEED_SAMPLES.length];
  f.sent = n + 1;
  return sendPackage(sample, String(parseInt(FEED_SAMPLES[0].scan_id, 10) + n), at);
}

function feedTick(at) {
  const f = {...feedState()};
  let keep = at - f.last_seen > 60;               // the time of the last request is written now and then
  if (at - f.last_seen > ACTIVE_WINDOW) f.idle = true;
  f.last_seen = at;
  if (f.idle) { f.idle = false; f.next_at = Math.max(f.next_at, at + FEED_FIRST); keep = true; }
  if (FEED_SAMPLES.length && at >= f.next_at && !scannerBusy(at) && !runningJobs(at).length &&
      reviewQueue(at).length < FEED_WAITING && scansKept() < MAX_SCANS) {
    sendFeed(f, at);
    f.next_at = at + FEED_SECONDS;
    keep = true;
  }
  if (keep) setKv("feed", f); else M.kv.set("feed", f);
}

// The Send scan button of the demo: the scanner sends the next sample now, if it is not sending one already
function sendNow(at) {
  if (scannerBusy(at)) throw new Refusal(409, "The scanner is still sending the previous scan. Send the next one when its analysis is done.");
  if (scansKept() >= MAX_SCANS) throw new Refusal(507, `This demo keeps at most ${MAX_SCANS} scans and has no room for more.`);
  const f = {...feedState()};
  const sent = sendFeed(f, at);
  f.next_at = at + FEED_SECONDS;
  setKv("feed", f);
  return sent;
}

// ---------- the history at the first start ----------
/* The reviewer's account and eight scans of the last hours, five of them decided by two operators, as the log of a
   shift would have them (demo_service.seed). */
async function seed() {
  const t = now();
  setKv("state_version", CONFIG.stateVersion);
  setKv("seeded", {at: iso(t)});
  await opAdd(CONFIG.operator, CONFIG.operatorPin, "operator", t);
  for (const name of SEED_OPERATORS) await opAdd(name, LOCKED, "operator", t - 9 * 86400);
  const onShift = new Set(), logouts = [];
  const login = (name, at) => {
    if (onShift.has(name)) return;
    onShift.add(name);
    setKv("operators", operators().map(o => (o.name === name ? {...o, last_login: iso(at)} : o)));
    writeLog(name, "operator", "login", {}, at);
  };
  const flushLogouts = until => {
    logouts.sort((a, b) => a[0] - b[0]);
    while (logouts.length && logouts[0][0] <= until) {
      const [at, name] = logouts.shift();
      writeLog(name, "operator", "logout", {}, at);
    }
  };
  const seeds = SAMPLES.filter(s => s.role === "seed").sort((a, b) => (b.minutes_ago || 0) - (a.minutes_ago || 0));
  const lastOf = {};
  for (const s of seeds) lastOf[(s.review || {}).by] = s.key;
  for (const s of seeds) {
    const start = t - (s.minutes_ago || 0) * 60, spec = s.review || {}, by = spec.by;
    flushLogouts(start - 600);
    if (by) login(by, start - 600);
    let pkg = null, rid, file;
    if (s.source === "scanner") {
      pkg = {source: "scanner", scan_id: s.scan_id, image_name: s.image_name || `HE_${s.scan_id}.tif`,
        received_at: utcIso(start - 2), attempt: 1, manifest: s.manifest ? [manifestEntry("manifest.txt", s.manifest)] : []};
      rid = scannerRid(s.scan_id, start);
      file = s.scan_id;
    } else {
      file = s.file;
      rid = makeRid(s.file, start);
    }
    put("results", rid, newRecord(rid, file, start, samplePicture(s)));
    let job = startAnalysis(M.results.get(rid), {t0: start, pkg, opts: {segment: true, no_container_analyse: false},
      live: false, register: false});
    let at = jobEnd(job);
    if (spec.region === "load" && s.load_box) {
      at += 150;
      writeLog(by, "operator", "analyse", {scan: rid, file, region: [...s.load_box]}, at);
      const first = visibleVersion(M.results.get(rid), at).result;
      job = startAnalysis(M.results.get(rid), {t0: at, pkg: first.source === "scanner" ? first.package : null,
        opts: {segment: false, no_container_analyse: true}, region: [...s.load_box], live: false, register: false});
      at = jobEnd(job);
    }
    if (!s.review) continue;
    const res = visibleVersion(M.results.get(rid), at).result;
    const truth = truthOf(s, res.region_px || [0, 0, ...s.size]), ids = Object.keys(truth);
    const user = {name: by, role: "operator"};
    at = Math.max(at + 20, start + 60 * (spec.after ?? 3) - 15 * (ids.length + 2));
    const changes = ids.map(fid => ({op: "verdict", finding: parseInt(fid, 10), value: truth[fid]}));
    const fa = ids.filter(fid => truth[fid] === "false_alarm");
    if (spec.false_alarm_note && fa.length) changes.push({op: "finding_note", finding: parseInt(fa[0], 10), text: spec.false_alarm_note});
    if (spec.pin && res.container) {      // an annotation (a box with a comment) at the doors
      const [, y1, x2, y2] = res.container.box;
      const box = [x2 - 200, y1 + pyRound(0.2 * (y2 - y1)), x2 - 15, y1 + pyRound(0.8 * (y2 - y1))];
      changes.push({op: "mark_add", kind: "annotation", box, text: spec.pin});
    }
    if (spec.note) changes.push({op: "scan_note", text: spec.note});
    changes.push({op: "decide", value: spec.decision});
    for (const change of changes) {
      at += 9 + 7 * randomBelow(3);
      reviewApply(rid, change, user, at);
    }
    if (by === SEED_OPERATORS[0] && lastOf[by] === s.key) logouts.push([at + 420, by]);
  }
  flushLogouts(t);
  await flush();
}

// ---- 60_routes.js ----
/* The demo server's routes (demo_service.py), behind the same login gate. The login is one per browser, as a cookie
would be: every tab of this browser is logged in as the last one who logged in. Answers that take a while (pictures,
files of the site) are made after the lock is let go ({later}). */

const SESSION_HOURS = 12, PIN_TRIES = 5, PIN_WINDOW = 60;
const SERVED_FILES = new Set(["report.png", "full.png", "crop.png", "result.json", "meta.json", "thumb.jpg", "events.json",
  "scan_thumb.jpg", "view.jpg", "view16.bin"]);
const REWRITTEN = new Set(["result.json", "meta.json", "report.png", "thumb.jpg", "crop.png", "events.json"]);
const SCREENS = new Set(["scan", "scans", "log", "operators", "license", "report"]);
const OPEN_PATHS = ["login", "logout", "static/", "robots.txt"];
const CLOSED_PATHS = ["api/v1/", "admin/"];   // the scanner software's API: the demo's scanner does not use HTTP

const later = fn => ({later: fn});
const refused = e => { if (e instanceof Refusal) return detail(e.status, e.reason); throw e; };
const notAllowed = () => detail(405, "Method Not Allowed");
function segment(text) { try { return decodeURIComponent(text); } catch (e) { return null; } }

function sessionUser(at) {
  const s = kv("session", null);
  if (!s) return null;
  if (s.exp < at) { setKv("session", null); return null; }
  return {name: s.name, role: s.role};
}

// ---------- pages ----------
const TEMPLATES = new Map();
async function template(name) {
  if (TEMPLATES.has(name)) return TEMPLATES.get(name);
  const r = await fetch(BASE + "pages/" + name + "?v=" + BUILD);
  if (!r.ok) throw new Error("page " + name + ": HTTP " + r.status);
  const text = await r.text();
  TEMPLATES.set(name, text);
  return text;
}
async function screenPage(screen, user) {
  const role = user.role === "supervisor" ? "supervisor" : "operator";
  const initial = (Array.from(String(user.name || ""))[0] || "").toUpperCase();     // the circles of the profile menu
  return html((await template(`${screen}.${role}.html`)).split("__DEMO_USER__").join(escHtml(user.name))
    .split("__DEMO_INITIAL__").join(escHtml(initial)));
}
async function loginPage(error, name, status = 200) {
  const variant = [name ? "name" : "", error ? "error" : ""].filter(Boolean).join("-") || "plain";
  const text = (await template(`login.${variant}.html`)).split("__DEMO_NAME__").join(escHtml(name || ""))
    .split("__DEMO_ERROR__").join(escHtml(error || ""));
  return html(text, status);
}

// ---------- the service ----------
function health(at) {
  const items = pageView(at).items;
  return {analysis: {ok: true, state: "ready"}, jobs_running: runningJobs(at).length,
    receiver: {on: true, accepting: true, error: null, disk_full: false, disk_free_gb: DISK_FREE_GB,
      waiting: items.filter(i => i.status === "queued").length, analysing: items.filter(i => i.status === "processing").length},
    license: LICENSE, software: {...SOFTWARE},
    scan_defaults: {no_container_analyse: settings().analyse_without_container, container_threshold: containerThreshold(),
      max_upload_mb: MAX_UPLOAD_MB},
    scale: settings().pixel_size};
}

async function jobsCreate({req, user}) {
  let form = null;
  try { form = await req.formData(); } catch (e) { form = null; }
  const file = form && form.get("file");
  if (!file || typeof file === "string") {
    return json({detail: [{type: "missing", loc: ["body", "file"], msg: "Field required", input: null}]}, 422);
  }
  const segmentFirst = formBool(form.get("segment"), true);
  const nca = form.has("no_container_analyse") ? formBool(form.get("no_container_analyse"), false) : settings().analyse_without_container;
  if (!file.size) return detail(400, "empty upload");
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return detail(413, `upload larger than ${MAX_UPLOAD_MB} MB`);
  if (scansKept() >= MAX_SCANS) return detail(507, `This demo keeps at most ${MAX_SCANS} scans and has no room for more.`);
  const filename = file.name || "scan", rid = makeRid(filename, now());
  const buf = await file.arrayBuffer();
  const sample = BY_SHA.get(await sha256hex(buf)) || null;
  put("results", rid, newRecord(rid, filename, now(), sample ? samplePicture(sample) : {}));   // the id is taken now
  let picture = null;
  if (!sample) {
    try { picture = await readUnknown(rid, buf); } catch (e) { picture = null; }
  }
  const t0 = now();
  if (!sample && !picture) {
    failedRun(M.results.get(rid), {t0, message: ERROR_IMAGE});
  } else {
    if (picture) put("results", rid, {...M.results.get(rid), size: [picture.W, picture.H], input: picture.info, has16: picture.has16});
    startAnalysis(M.results.get(rid), {t0, opts: {segment: segmentFirst, no_container_analyse: nca}});
  }
  await flush();
  return json({id: rid, events: `/api/jobs/${rid}/events`, file: filename});
}

function jobStatus(rid, at) {
  const job = M.jobs.get(rid);
  if (!job) return notFound();
  const sent = job.events.filter(e => job.t0 + e.t <= at);
  return json({id: rid, file: job.file, done: at >= jobEnd(job), events: sent.length, last: sent.length ? sent[sent.length - 1] : null});
}

// The live events of a run, each when its time has come, then "end"
function jobEvents(event, rid) {
  const job = M.jobs.get(rid);
  if (!job) return notFound();
  let timer = null, closed = false, i = 0, quiet = Date.now(), finish = null;
  const finished = new Promise(resolve => { finish = resolve; });
  const stop = () => { if (!closed) { closed = true; clearTimeout(timer); finish(); } };
  const stream = new ReadableStream({
    start(ctl) {
      const send = s => { try { ctl.enqueue(TEXT.encode(s)); } catch (e) { stop(); } };
      send(": connected\n\n");
      const step = () => {
        if (closed) return;
        const t = now();
        while (i < job.events.length && job.t0 + job.events[i].t <= t) {
          const ev = job.events[i++];
          send(`event: ${ev.type}\ndata: ${JSON.stringify(ev)}\n\n`);
          quiet = Date.now();
        }
        if (i >= job.events.length) {
          send("event: end\ndata: {}\n\n");
          try { ctl.close(); } catch (e) { /* the page has gone */ }
          stop();
          return;
        }
        if (Date.now() - quiet > 15000) { send(": keepalive\n\n"); quiet = Date.now(); }
        timer = setTimeout(step, Math.max(20, Math.min(1000, (job.t0 + job.events[i].t - t) * 1000)));
      };
      step();
    },
    cancel() { stop(); },
  });
  try { event.waitUntil(finished); } catch (e) { /* the browser keeps the worker for the open stream anyway */ }
  return new Response(stream, {headers: {"Content-Type": "text/event-stream", "Cache-Control": "no-cache", "X-Accel-Buffering": "no"}});
}

function listResults(limit, at) {
  const out = [];
  for (const rid of [...M.results.keys()].sort().reverse()) {
    if (out.length >= limit) break;
    const rec = M.results.get(rid), v = rec.deleted ? null : visibleVersion(rec, at);
    if (!v) continue;
    out.push({...v.meta, review: summary(rec.review, (v.meta.findings || []).map(f => f.n))});
  }
  return out;
}

function resultRemove(rid, user, at) {
  if (!ridOk(rid)) return notFound();
  if (user.role !== "supervisor") return detail(403, "only a supervisor removes a scan from the list");
  if (jobBusy(rid, at)) return detail(409, "this scan is still being analysed");
  const rec = M.results.get(rid);
  if (!rec || rec.deleted) return notFound();
  put("results", rid, {...rec, deleted: true});
  if (M.jobs.has(rid)) drop("jobs", rid);
  writeLog(user.name, user.role, "remove", {scan: rid}, at);
  return json({id: rid, deleted: true});
}

function resultRestore(rid, user, at) {
  if (!ridOk(rid)) return notFound();
  if (user.role !== "supervisor") return detail(403, "only a supervisor removes a scan from the list");
  const rec = M.results.get(rid);
  if (!rec || !rec.deleted) return notFound();
  put("results", rid, {...rec, deleted: false});
  writeLog(user.name, user.role, "restore", {scan: rid}, at);
  return json({id: rid, restored: true});
}

// A scan in which no container was found is analysed in its own result: the region the operator selected, or the
// whole frame. One being analysed, analysed already or decided is not analysed again (409).
async function analyseAgainRoute({req, user}, rid) {
  let form = null;
  try { form = await req.formData(); } catch (e) { form = null; }
  const text = form ? form.get("region") : null;
  const at = now();
  let chosen = null;
  if (typeof text === "string" && text.trim()) {
    const box = text.split(",").map(v => { const s = v.trim(), x = s === "" ? NaN : Number(s); return Number.isFinite(x) ? pyRound(x) : NaN; });
    if (box.length !== 4 || box.some(Number.isNaN) || Math.min(box[0], box[1]) < 0 || box[2] - box[0] < MIN_REGION ||
        box[3] - box[1] < MIN_REGION) {
      return detail(400, `region: x0,y0,x1,y1 in pixels of the scan, at least ${MIN_REGION} px each way`);
    }
    chosen = box;
  }
  const rec = ridOk(rid) ? M.results.get(rid) : null, v = rec && !rec.deleted ? visibleVersion(rec, at) : null;
  if (!v) return detail(404, "no such scan");
  if (jobBusy(rid, at)) return detail(409, "This scan is being analysed now.");
  if (v.meta.risk !== "no_container") return detail(409, "This scan was analysed already.");
  if (rec.review && rec.review.decision) return detail(409, "This scan already has a decision: it is not analysed again.");
  if (chosen) {
    const [W, H] = rec.size;
    chosen = [Math.max(0, chosen[0]), Math.max(0, chosen[1]), Math.min(W, chosen[2]), Math.min(H, chosen[3])];
    if (chosen[2] - chosen[0] < MIN_REGION || chosen[3] - chosen[1] < MIN_REGION) {
      return detail(400, `region: the selected region is not inside the scan (${W}x${H} px)`);
    }
  }
  const res = v.result, pkg = res.source === "scanner" && res.package && typeof res.package === "object" ? res.package : null;
  writeLog(user.name, user.role, "analyse", {scan: rid, file: rec.file, region: chosen}, at);
  startAnalysis({...rec, input: res.input || rec.input}, {t0: at, pkg, opts: {segment: false, no_container_analyse: true}, region: chosen});
  await flush();
  return json({id: rid, events: `/api/jobs/${rid}/events`, file: rec.file});
}

async function sampleFile(key, name, type) {
  const r = await fetch(sampleUrl(key, name));
  if (!r.ok) return notFound();
  return new Response(r.body, {headers: {"Content-Type": type}});
}
async function blobFile(key, type) {
  const buf = await getBlob(key);
  return buf ? bytesResponse(buf, type) : notFound();
}

function resultFile(rid, name, at) {
  if (!SERVED_FILES.has(name) || !ridOk(rid)) return notFound();
  const rec = M.results.get(rid);
  if (!rec || rec.deleted) return notFound();
  const fresh = REWRITTEN.has(name) ? {"Cache-Control": "no-cache"} : {};
  const vi = visibleIndex(rec, at), v = vi >= 0 ? rec.versions[vi] : null, snap = {...rec};
  switch (name) {
    case "result.json": return v ? json(v.result, 200, fresh) : notFound();
    case "meta.json": return v ? json(v.meta, 200, fresh) : notFound();
    case "events.json": {
      const evs = v ? v.events : rec.failed && rec.failed.at <= at ? rec.failed.events : null;
      return evs ? json(evs, 200, fresh) : notFound();
    }
    case "view.jpg":
      if (!rec.size) return notFound();
      return later(() => (rec.sample ? sampleFile(rec.sample, name, "image/jpeg") : blobFile(rid + "/" + name, "image/jpeg")));
    case "view16.bin":
      if (!rec.has16) return notFound();
      return later(() => (rec.sample ? sampleFile(rec.sample, name, "application/octet-stream")
        : blobFile(rid + "/" + name, "application/octet-stream")));
    case "scan_thumb.jpg":
      if (!rec.size) return notFound();
      if (rec.sample) return later(() => sampleFile(rec.sample, name, "image/jpeg"));
      return later(async () => bytesResponse(await scanPicture(snap, name), "image/jpeg"));
    case "full.png":
      if (!rec.size) return notFound();
      return later(async () => bytesResponse(await scanPicture(snap, name), "image/png"));
    case "report.png":
    case "thumb.jpg":
      if (!v) return notFound();
      return later(async () => bytesResponse(await versionPicture(snap, vi, name), name.endsWith(".png") ? "image/png" : "image/jpeg", fresh));
    case "crop.png":
      if (!v || v.pic.kind !== "report") return notFound();
      return later(async () => bytesResponse(await versionPicture(snap, vi, name), "image/png", fresh));
  }
  return notFound();
}

async function settingsChange({req, user}) {
  if (user.role !== "supervisor") return detail(403, "only a supervisor changes the settings of the service");
  let body = null;
  try { body = await req.json(); } catch (e) { body = null; }
  const keys = body && typeof body === "object" && !Array.isArray(body) ? Object.keys(body) : [];
  if (keys.length !== 1 || !["analyse_without_container", "container_threshold", "pixel_size"].includes(keys[0])) {
    return detail(400, "one setting: analyse_without_container, container_threshold or pixel_size");
  }
  const key = keys[0], [low, high] = CONTAINER_RANGE;
  let value = body[key];
  if (key === "analyse_without_container" && typeof value !== "boolean") return detail(400, "analyse_without_container must be true or false");
  if (key === "container_threshold") {
    if (value !== null && (typeof value !== "number" || !(value >= low && value <= high))) {
      return detail(400, `the container threshold must be from ${low.toFixed(2)} to ${high.toFixed(2)}`);
    }
    value = value === null ? null : Math.round(value * 1000) / 1000;
  }
  if (key === "pixel_size" && value !== null) {   // millimetres per pixel across and down: Set scale for every scan
    const [lo, hi] = PIXEL_RANGE, ok = v => typeof v === "number" && v >= lo && v <= hi;
    if (typeof value !== "object" || Array.isArray(value) || Object.keys(value).sort().join() !== "x,y" || !ok(value.x) || !ok(value.y)) {
      return detail(400, `the pixel size is a width and a height in millimetres, each from ${lo} to ${hi}`);
    }
    value = {x: Math.round(value.x * 1e4) / 1e4, y: Math.round(value.y * 1e4) / 1e4};
  }
  const at = now();
  setKv("settings", {...settings(), [key]: value});
  writeLog(user.name, user.role, "setting", {key, value}, at);
  await flush();
  return json({...serviceSettings(), pixel_size: settings().pixel_size});
}

async function reviewRoute({req, method, user}, rid) {
  if (!ridOk(rid)) return notFound();
  const at = now();
  if (method === "GET") { try { return json(reviewView(rid, at)); } catch (e) { return refused(e); } }
  let change;
  try { change = await req.json(); } catch (e) { return detail(400, "a change is a JSON object"); }
  try {
    const r = reviewApply(rid, change, user, at);
    await flush();
    return json(r);
  } catch (e) { return refused(e); }
}

async function operatorsRoute({req, method, user}, name) {
  if (user.role !== "supervisor") return detail(403, "only a supervisor manages the operators");
  if (method === "GET" && name === null) return json({items: operators().map(publicOp), supervisor: SUPERVISOR});
  let body;
  try { body = await req.json(); } catch (e) { body = null; }
  if (!body || typeof body !== "object" || Array.isArray(body)) return detail(400, "expected a JSON object");
  const at = now();
  let op;
  try {
    op = name === null ? await opAdd(body.name, body.pin, "role" in body ? body.role : "operator", at)
      : await opUpdate(name, {pin: body.pin, role: body.role, disabled: body.disabled});
  } catch (e) { return refused(e); }
  if (name === null) {
    writeLog(user.name, user.role, "operator_add", {operator: op.name, account_role: op.role}, at);
  } else {
    const has = k => body[k] !== null && body[k] !== undefined;
    if (has("pin") || has("role") || has("disabled")) {       // an account change ends that operator's login
      const s = kv("session", null);
      if (s && fold(s.name) === fold(op.name)) setKv("session", null);
    }
    writeLog(user.name, user.role, "operator_change", {operator: op.name, ...(has("role") ? {account_role: body.role} : {}),
      ...(has("disabled") ? {disabled: body.disabled} : {}), ...(has("pin") ? {pin: "changed"} : {})}, at);
  }
  await flush();
  return json(op);
}

async function loginSubmit({req}) {
  let form = null;
  try { form = await req.formData(); } catch (e) { form = null; }
  const pin = String((form && form.get("pin")) ?? ""), name = String((form && form.get("name")) ?? "").trim(), at = now();
  const fails = kv("pin_fails", []).filter(t => at - t < PIN_WINDOW);
  if (fails.length >= PIN_TRIES) return loginPage("Too many attempts. Try again in a minute.", name, 429);
  let user = null;
  if (!name || fold(name) === fold(SUPERVISOR)) {
    if (pin === CONFIG.pin) user = {name: SUPERVISOR, role: "supervisor"};
  } else {
    const op = await opCheck(name, pin, at);
    if (op) user = {name: op.name, role: op.role};
  }
  if (!user) {
    setKv("pin_fails", [...fails, at]);
    await flush();
    return loginPage(name ? "Wrong name or PIN." : "Wrong PIN.", name, 401);
  }
  setKv("pin_fails", fails);
  setKv("session", {...user, exp: at + SESSION_HOURS * 3600});
  writeLog(user.name, user.role, "login", {}, at);
  await flush();
  return redirect("scan", 303);
}

async function logout() {
  const s = kv("session", null);
  if (s) { writeLog(s.name, s.role, "logout", {}, now()); setKv("session", null); }
  await flush();
  return redirect("login", 303);
}

async function download() {
  const r = await fetch(BASE + "downloads/sample-scans.zip?v=" + BUILD);
  if (!r.ok) return notFound();
  return new Response(r.body, {headers: {"Content-Type": "application/zip",
    "Content-Disposition": 'attachment; filename="sample-scans.zip"'}});
}

// ---------- the gate and the table of routes ----------
async function route(ctx) {
  const {path, method} = ctx, at = now();
  if (path === "api/demo/reset") {                      // reset.html: open to every page of this browser
    if (method !== "POST") return notAllowed();
    await wipe();
    await seed();
    return json({reset: true});
  }
  if (CLOSED_PATHS.some(p => path.startsWith(p))) return notFound();
  const user = sessionUser(at);
  if (user) {
    if (path !== "api/demo/send") feedTick(at);
    const out = await dispatch({...ctx, user});
    await flush();
    return out;
  }
  if (OPEN_PATHS.some(p => path.startsWith(p))) return dispatch({...ctx, user: null});
  if (method === "GET" && !path.startsWith("api/") && !path.startsWith("results/") && !path.startsWith("health")) return redirect("login", 303);
  return detail(401, "login required");
}

async function dispatch(ctx) {
  const {path, method, user, url} = ctx, at = now(), q = url.searchParams;
  const only = (want, fn) => (method === want ? fn() : notAllowed());
  let m;
  if (path === "") return only("GET", () => redirect("scan", 307));
  if (SCREENS.has(path)) return only("GET", () => screenPage(path, user));
  if (path === "login") return method === "GET" ? loginPage(null, "") : only("POST", () => loginSubmit(ctx));
  if (path === "logout") return only("POST", () => logout());
  if (path === "health") return only("GET", () => json(health(at)));
  if (path === "api/me") return only("GET", () => json({login: true, name: user ? user.name : null, role: user ? user.role : null}));
  if (path === "api/queue") return only("GET", () => json(pageView(at)));
  if (path === "api/jobs") return only("POST", () => jobsCreate(ctx));
  if ((m = /^api\/jobs\/([^/]+)$/.exec(path))) return only("GET", () => jobStatus(segment(m[1]), at));
  if ((m = /^api\/jobs\/([^/]+)\/events$/.exec(path))) return only("GET", () => jobEvents(ctx.event, segment(m[1])));
  if (path === "api/results") return only("GET", () => json(listResults(Math.min(Math.max(intParam(q.get("limit"), 40), 1), 1000), at)));
  if ((m = /^api\/results\/([^/]+)$/.exec(path))) return only("DELETE", () => resultRemove(segment(m[1]) || "", user, at));
  if ((m = /^api\/results\/([^/]+)\/restore$/.exec(path))) return only("POST", () => resultRestore(segment(m[1]) || "", user, at));
  if ((m = /^api\/results\/([^/]+)\/analyse$/.exec(path))) return only("POST", () => analyseAgainRoute(ctx, segment(m[1]) || ""));
  if ((m = /^api\/results\/([^/]+)\/review$/.exec(path))) {
    return method === "GET" || method === "POST" ? reviewRoute(ctx, segment(m[1]) || "") : notAllowed();
  }
  if ((m = /^results\/([^/]+)\/([^/]+)$/.exec(path))) return only("GET", () => resultFile(segment(m[1]) || "", segment(m[2]) || "", at));
  if (path === "api/settings") return only("PUT", () => settingsChange(ctx));
  if (path === "api/review/next") {     // later: the scans left for later on the Scan screen (comma-separated)
    return only("GET", () => json(nextAfter(q.get("current"), new Set((q.get("later") || "").split(",").slice(0, 500).filter(Boolean)), at)));
  }
  if (path === "api/review/log") {
    return only("GET", () => json({items: readLog({limit: Math.min(Math.max(intParam(q.get("limit"), 500), 1), 5000),
      by: q.get("by"), scan: q.get("scan"), op: q.get("op")})}));
  }
  if (path === "api/license") {
    if (method === "GET") return json(LICENSE);
    return only("POST", () => detail(400, "This is a demo: license files are not installed here."));
  }
  if (path === "api/operators") return method === "GET" || method === "POST" ? operatorsRoute(ctx, null) : notAllowed();
  if ((m = /^api\/operators\/([^/]+)$/.exec(path))) return only("POST", () => operatorsRoute(ctx, segment(m[1]) || ""));
  if (path === "downloads/sample-scans.zip") return only("GET", () => later(download));
  if (path === "api/demo/send") {
    return only("POST", async () => {
      try { const sent = sendNow(at); await flush(); return json(sent); } catch (e) { return refused(e); }
    });
  }
  return notFound();
}

// ---- 90_main.js ----
/* The service worker itself: every request of the pages under the site's address comes here, except the files of
the site (PASS), which the browser loads as they are. */

const PASS = ["static/", "samples/", "demo/", "pages/", "sw.js", "index.html", "404.html", "reset.html", "robots.txt",
  ".nojekyll", ".build.json", "README.md"];

const ERROR_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Demo · error</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111318;color:#eceff1;font:16px/1.5 system-ui,sans-serif}
main{max-width:34rem;padding:24px}a{color:#4fc3f7}</style></head>
<body><main><h1>This page could not be shown</h1><p>The demo running in this browser did not answer it. Reload the page.
If that does not help, <a href="${BASE}reset.html">start the demo over</a>.</p></main></body></html>`;

async function handle(event, url, path) {
  try {
    await ready();
    const req = event.request;
    const out = await serial(() => route({event, req, url, path, method: req.method}));
    return out && out.later ? await out.later() : out;
  } catch (e) {
    console.error("demo server:", e);
    if (event.request.mode === "navigate") return html(ERROR_PAGE, 500);
    return new Response("Internal Server Error", {status: 500, headers: {"Content-Type": "text/plain; charset=utf-8"}});
  }
}

self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", event => { event.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const path = url.pathname.slice(BASE.length);
  if (PASS.some(p => (p.endsWith("/") ? path.startsWith(p) : path === p))) return;
  event.respondWith(handle(event, url, path));
});
