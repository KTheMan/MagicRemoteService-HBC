
ArrayBuffer.prototype.toString = function(base) {
	return Array.prototype.slice.call(new Uint8Array(this)).map(function(x) {
		return ("00" + x.toString(base)).slice(-2);
	}).join("");
};

Window.prototype.oneEventListener = function(strType, fListener) {
	function Handler(inEvent) {
		this.removeEventListener(strType, Handler);
			if(fListener(inEvent) === false) {
			this.addEventListener(strType, Handler);
		}
	}
	this.addEventListener(strType, Handler);
};
Element.prototype.oneEventListener = Window.prototype.oneEventListener;
Document.prototype.oneEventListener = Window.prototype.oneEventListener;

Object.prototype.spread = function(o) {
	for(var strProperty in this) {
		if(strProperty in o) {
			this[strProperty] = o[strProperty];
		}
	}
};

Object.prototype.toString = function() {
	const arrAncestor = [];
	return JSON.stringify(this, function(k, o) {
		if(typeof o !== "object" || o === null) {
			return o;
		} else {
			while(arrAncestor.length > 0 && arrAncestor[arrAncestor.length - 1] !== this) {
				arrAncestor.pop();
			}
			if(arrAncestor.indexOf(o) !== -1 ) {
				return "[Circular]";
			}
			arrAncestor.push(o);
			return o;
		}
	});
};

function startInterval(callback, ms) {
	callback();
	return setInterval(callback, ms);
}

function readJson(fCallback, strPath) {
	var xhr = new XMLHttpRequest();
	xhr.onload = function(e) {
		fCallback(JSON.parse(xhr.responseText));
	};
	xhr.onerror = function(e) {
		fCallback();
	};
	xhr.open("GET", strPath, true);
	xhr.send(null);
}

const bDebug = false;

const MessageType = {
	PositionRelative: 0x00,
	PositionAbsolute: 0x01,
	Wheel: 0x02,
	Visible: 0x03,
	Key: 0x04,
	Unicode: 0x05,
	Shutdown: 0x06
}

const uiRemoteEvent = 200;
const strAppId = "com.cathwyler.magicremoteservice";
const aSensor = {
	dFactor: 50,
	dSpeed: 9,
}

// Each HDMI input the user configures gets its own PC connection profile,
// picked at runtime (see ProfilesLoad/ActivateProfile) instead of being
// baked into the build like the old per-input packaged installs were.
const arrInputList = [
	{ inputId: "HDMI_1", inputAppId: "com.webos.app.hdmi1", inputName: "HDMI 1" },
	{ inputId: "HDMI_2", inputAppId: "com.webos.app.hdmi2", inputName: "HDMI 2" },
	{ inputId: "HDMI_3", inputAppId: "com.webos.app.hdmi3", inputName: "HDMI 3" },
	{ inputId: "HDMI_4", inputAppId: "com.webos.app.hdmi4", inputName: "HDMI 4" }
];
var pActive = null;

const strPath = webOS.fetchAppRootPath();
var arrVersion = null;
var oString = null;

var deKeyboard = document.getElementById("keyboard");
var deVideo = document.getElementById("video");

var deScreenToast = null;
function Toast(strTitle, strMessage) {
	if(ScreenExist(deScreenToast)) {
		ScreenCancel(deScreenToast, false);
	}
	deScreenToast = document.createElement("div");
	deScreenToast.className = "screen flex justify-center align-flex-end";
	var deToast = document.createElement("div");
	deToast.className = "window toast";
	deToast.addEventListener("click", function() {
		ScreenCancel(deScreenToast, false);
	});
	if(strTitle.length) {
		var dePopupTitle = document.createElement("div");
		dePopupTitle.className = "title";
		dePopupTitle.innerText = strTitle;
		deToast.appendChild(dePopupTitle);
	}
	if(strMessage.length) {
		var dePopupMessage = document.createElement("div");
		dePopupMessage.className = "message";
		dePopupMessage.innerText = strMessage;
		deToast.appendChild(dePopupMessage);
	}
	deScreenToast.appendChild(deToast);
	document.body.appendChild(deScreenToast);
}

function Dialog(strTitle, strMessage, arrButton) {
	CursorShowCountIf0();
	var deScreenDialog = document.createElement("div");
	deScreenDialog.className = "screen flex justify-center align-center";
	var deDialog = document.createElement("div");
	deDialog.className = "window dialog";
	if(strTitle.length) {
		var dePopupTitle = document.createElement("div");
		dePopupTitle.className = "title";
		dePopupTitle.innerText = strTitle;
		deDialog.appendChild(dePopupTitle);
	}
	if(strMessage.length) {
		var dePopupMessage = document.createElement("div");
		dePopupMessage.className = "message";
		dePopupMessage.innerText = strMessage;
		deDialog.appendChild(dePopupMessage);
	}
	if(arrButton.length) {
		var dePopupButton = document.createElement("div");
		dePopupButton.className = "button flex justify-flex-end align-center";
		arrButton.forEach(function(bButton) {
			var deButton = document.createElement("button");
			deButton.innerText = bButton.strName;
			deButton.addEventListener("click", function() {
				ScreenCancel(deScreenDialog);
			});
			deButton.addEventListener("click", bButton.fAction);
			dePopupButton.appendChild(deButton);
		});
		deDialog.appendChild(dePopupButton);
	}
	deScreenDialog.appendChild(deDialog);
	document.body.appendChild(deScreenDialog);
	return deScreenDialog;
}

function ScreenExist(deScreen) {
	return deScreen !== null && deScreen.parentNode !== null;
}

function ScreenCancel(deScreen, bCursor) {
	document.body.removeChild(deScreen);
	if(bCursor === undefined || bCursor === true) {
		CursorHideCountIf0();
	}
}

function Log() {
	console.log.apply(console, arguments);
	Toast(oString.strLogTitle, Array.prototype.slice.call(arguments).map(function(o) {
		if(typeof o !== "object" || o === null) {
			return o;
		} else {
			return o.toString();
		}
	}).join(""));
}

function LogIfDebug() {};
if(bDebug) {
	LogIfDebug = function() {
		Log.apply(this, arguments);
	}
}

function Warn() {
	console.warn.apply(console, arguments);
	Toast(oString.strWarnTitle, Array.prototype.slice.call(arguments).map(function(o) {
		if(typeof o !== "object" || o === null) {
			return o;
		} else {
			return o.toString();
		}
	}).join(""));
}

function Error() {
	console.error.apply(console, arguments);
	Toast(oString.strErrorTitle, Array.prototype.slice.call(arguments).map(function(o) {
		if(typeof o !== "object" || o === null) {
			return o;
		} else {
			return o.toString();
		}
	}).join(""));
}

function AppVisible() {};

function CursorVisible() {};

function AppFocus() {
	return document.hasFocus() === true;
};

function KeyboardVisible() {
	return document.activeElement === deKeyboard;
};

function CursorHide() {};
function CursorShow() {};
var iCursor = 1;
function CursorHideCountIf0() {
	iCursor--;
	if (iCursor == 0) {
		CursorHide();
	}
};
function CursorShowCountIf0() {
	if (iCursor == 0) {
		CursorShow();
	}
	iCursor++;
};

var deScreenInput = null;
var iIntervalWakeOnLan = 0;
var iTimeoutSourceStatus = 0;
var pbInputSourceStatus = null;
function InputStatus() {
	return pbInputSourceStatus === true;
}
function InputConnected() {};
function InputDisconnected() {};
// Picks the InputConnected/InputDisconnected behavior for the active profile -
// previously a compile-time bInputDirect constant, now per-profile at runtime.
function ApplyInputDirectBehavior(bInputDirect) {
	if(bInputDirect) {
		InputConnected = function() {
			if(iIntervalWakeOnLan) {
				clearInterval(iIntervalWakeOnLan);
				iIntervalWakeOnLan = 0;
			}
			if(iTimeoutSourceStatus) {
				clearTimeout(iTimeoutSourceStatus);
				iTimeoutSourceStatus = 0;
			}
			if(ScreenExist(deScreenInput)) {
				ScreenCancel(deScreenInput);
			}
		};
		InputDisconnected = function() {
			deScreenInput = Dialog(oString.strAppTittle, oString.strInputDirectDisconnect, [
				{
					strName: oString.strInputDirectDisconnectStart,
					fAction: function() {
						iIntervalWakeOnLan = startInterval(function() {
							SendWol({
								arrMac: pActive.arrMac
							}, pActive.strBroadcast);
						}, 5000);
						iTimeoutSourceStatus = setTimeout(function() {
							iTimeoutSourceStatus = 0;
							deScreenInput = Dialog(oString.strAppTittle, oString.strInputDirectDisconnectWakeOnLanFailure, []);
						}, 5000);
					}
				}
			]);
		};
	} else {
		InputConnected = function() {
			if(ScreenExist(deScreenInput)) {
				ScreenCancel(deScreenInput);
			}
		};
		InputDisconnected = function() {
			deScreenInput = Dialog(oString.strAppTittle, oString.strInputIndirectDisconnect, []);
		};
	}
}
function SubscriptionInputStatus() {
	webOS.service.request("luna://com.webos.service.eim", {
		method: "getAllInputStatus",
		parameters: {
			subscribe: true
		},
		onSuccess: function(inResponse) {
			switch(inResponse.subscribed) {
				case true:
					LogIfDebug(oString.strGetAllInputStatusSuccess);
				case undefined:
					if(pActive === null) {
						break;
					}
					var pbLastInputSourceStatus = pbInputSourceStatus;
					inResponse.devices.forEach(function(dDevice) {
						if(pActive.inputId === dDevice.id) {
							pbInputSourceStatus = dDevice.activate;
						}
					});
					if(pbLastInputSourceStatus === null || pbLastInputSourceStatus !== pbInputSourceStatus) {
						if(pbInputSourceStatus) {
							LogIfDebug(oString.strInputConnected);
							InputConnected();
							if(AppVisible()) {
								Open();
							}
						} else {
							LogIfDebug(oString.strInputDisconnected);
							if(pbLastInputSourceStatus !== null && AppVisible()) {
								Close();
							}
							InputDisconnected();
						}
					}
					break;
				default:
					Error(oString.strGetAllInputStatusFailure);
					break;
				}
		},
		onFailure: function(inError) {
			Error(oString.strGetAllInputStatusFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
			if(pActive !== null) {
				Open();
			}
		}
	});
}

// webOSSystem.launchReason/launchParams were confirmed useless for telling
// a plain Home-launcher open apart from webOS switching the active input
// (neither carries that signal on this platform). Rather than guess at a
// platform signal, the on-TV service (service.js) now watches the bound
// HDMI inputs itself via SSAP foreground-app monitoring and explicitly
// calls launch() with its own marker params when one goes foreground - see
// arrBoundInputAppId/setBoundInputs in service.js. Since we control those
// params ourselves, reading them back here is unambiguous: present and
// magicRemoteAuto === true means the service just switched us in for a
// bound input; anything else (empty, or missing entirely) is a direct
// launch - Home icon, relaunch, whatever - and always shows config.
function LaunchParams() {
	try {
		var strParams = arrVersion[0] > 4 ? webOSSystem.launchParams : PalmSystem.launchParams;
		return JSON.parse(strParams);
	} catch(eError) {
		return {};
	}
}

function ActivateProfile(pProfile) {
	pActive = pProfile;
	pActive.arrMac = pProfile.mac.split(":").map(function(x) {
		return parseInt(x, 16);
	});
	pActive.strBroadcast = pProfile.sendIp.split(".").map(function(x, i) {
		return (x | (parseInt(pProfile.mask.split(".")[i], 10) ^ 0xFF)).toString(10);
	}).join(".");
	ApplyInputDirectBehavior(pProfile.inputDirect);
	ApplySocketBehavior(pProfile.inputDirect);
	HideConfig();
	SubscriptionGetSensorData();
	SubscriptionDomEvent();
	SubscriptionClose();
	LaunchInput();
}

// ---- Profile persistence ----

const strProfilesKey = "MagicRemoteServiceProfiles";

function ProfilesLoad() {
	try {
		var arrProfile = JSON.parse(localStorage.getItem(strProfilesKey));
		return Array.isArray(arrProfile) ? arrProfile : [];
	} catch(eError) {
		return [];
	}
}

function ProfilesSave(arrProfile) {
	localStorage.setItem(strProfilesKey, JSON.stringify(arrProfile));
}

// ---- Bound-input registration (service.js) ----
//
// Inputs used to be switched to via a virtual EIM device (addDevice), which
// added its own "Magic Remote" entry to the TV's real input list alongside
// the actual HDMI port - confusing, since selecting either one led here.
// Now the real HDMI inputs are overlaid directly (see arrInputList/
// LaunchInput), and service.js's foreground-app monitor is what switches us
// in automatically; it just needs to know which inputAppIds are bound, since
// it has no access to this page's localStorage.

function DefaultConnectionName(pInput) {
	return pInput.inputName + " (Magic Remote)";
}

function PushBoundInputs(arrProfile) {
	webOS.service.request("luna://" + strAppId + ".service", {
		method: "setBoundInputs",
		parameters: {
			arrInputAppId: arrProfile.map(function(pProfile) {
				return pProfile.inputAppId;
			})
		},
		onSuccess: function() {},
		onFailure: function(inError) {
			Error(oString.strSetBoundInputsFailure + " [", inError.errorCode, ", ", inError.errorText, "]");
		}
	});
}

// One-time cleanup for anyone upgrading from a build that registered the
// old virtual EIM device - deleteDevice is a harmless no-op if there's
// nothing to remove, so failure isn't worth reporting either way.
const strEimCleanupKey = "MagicRemoteServiceEimCleanupDone";
function CleanupLegacyEimDevice() {
	if(localStorage.getItem(strEimCleanupKey) === "1") {
		return;
	}
	webOS.service.request("luna://com.webos.service.eim", {
		method: "deleteDevice",
		parameters: {
			appId: strAppId
		},
		onSuccess: function() {
			localStorage.setItem(strEimCleanupKey, "1");
		},
		onFailure: function() {
			localStorage.setItem(strEimCleanupKey, "1");
		}
	});
}

// ---- Configuration screen ----
//
// Shown whenever this launch wasn't service.js switching us into one of the
// user's bound inputs (see LaunchParams) - i.e. a plain Home-launcher open,
// including one where the TV happens to already be sitting on a bound
// input. Doubles as a health check: each configured profile's PC-side
// connection is probed and reported here.

var deConfig = document.getElementById("config");
var deConfigList = document.getElementById("configList");
var deConfigForm = document.getElementById("configForm");
var deConfigInput = document.getElementById("configInput");
var deConfigName = document.getElementById("configName");
var deConfigIp = document.getElementById("configIp");
var deConfigPort = document.getElementById("configPort");
var deConfigMask = document.getElementById("configMask");
var deConfigMac = document.getElementById("configMac");
var deConfigLongClick = document.getElementById("configLongClick");
var deConfigInputDirect = document.getElementById("configInputDirect");
var strConfigEditingInputId = null;

function ShowConfig(arrProfile) {
	document.getElementById("configTitle").innerText = oString.strAppTittle;
	document.getElementById("configAddButton").innerText = oString.strConfigAddProfile;
	document.getElementById("configInputLabel").innerText = oString.strConfigInputLabel;
	document.getElementById("configNameLabel").innerText = oString.strConfigNameLabel;
	document.getElementById("configIpLabel").innerText = oString.strConfigPCIPLabel;
	document.getElementById("configPortLabel").innerText = oString.strConfigPCPortLabel;
	document.getElementById("configMaskLabel").innerText = oString.strConfigPCMaskLabel;
	document.getElementById("configMacLabel").innerText = oString.strConfigPCMacLabel;
	document.getElementById("configLongClickLabel").innerText = oString.strConfigLongClickLabel;
	document.getElementById("configInputDirectLabel").innerText = oString.strConfigInputDirectLabel;
	document.getElementById("configSaveButton").innerText = oString.strConfigSaveProfile;
	document.getElementById("configCancelButton").innerText = oString.strConfigCancel;
	RenderConfigList(arrProfile);
	deConfig.style.display = "";
}

function HideConfig() {
	AbortHealthChecks();
	deConfig.style.display = "none";
}

function RenderConfigList(arrProfile) {
	AbortHealthChecks();
	deConfigList.innerHTML = "";
	deConfigForm.style.display = "none";
	if(arrProfile.length === 0) {
		var deEmpty = document.createElement("div");
		deEmpty.innerText = oString.strConfigNoProfiles;
		deConfigList.appendChild(deEmpty);
	} else {
		arrProfile.forEach(function(pProfile) {
			var deItem = document.createElement("div");
			deItem.className = "config-list-item";
			var deInfo = document.createElement("span");
			deInfo.className = "config-list-info";
			var deLabel = document.createElement("span");
			deLabel.className = "config-list-label";
			deLabel.innerText = (pProfile.connectionName || DefaultConnectionName(pProfile)) + " - " + pProfile.sendIp;
			var deStatus = document.createElement("span");
			deStatus.className = "config-health config-health-checking";
			deStatus.innerText = oString.strConfigHealthChecking;
			deInfo.appendChild(deLabel);
			deInfo.appendChild(deStatus);
			deItem.appendChild(deInfo);
			var deButtonGroup = document.createElement("span");
			var deEditButton = document.createElement("button");
			deEditButton.type = "button";
			deEditButton.innerText = oString.strConfigEditProfile;
			deEditButton.addEventListener("click", function() {
				OpenConfigForm(pProfile);
			});
			var deDeleteButton = document.createElement("button");
			deDeleteButton.type = "button";
			deDeleteButton.className = "btn-delete";
			deDeleteButton.innerText = oString.strConfigDeleteProfile;
			deDeleteButton.addEventListener("click", function() {
				DeleteProfile(pProfile);
			});
			deButtonGroup.appendChild(deEditButton);
			deButtonGroup.appendChild(deDeleteButton);
			deItem.appendChild(deButtonGroup);
			deConfigList.appendChild(deItem);
			CheckProfileHealth(pProfile, deStatus);
		});
	}
}

// Health check for each configured profile's PC-side service, shown on the
// config screen so a manual (non-EIM) launch reports whether the
// configured desktop software instance(s) are actually reachable, without
// requiring the full remote-control connection/overlay to be active.
var arrHealthCheckSocket = [];
function AbortHealthChecks() {
	arrHealthCheckSocket.forEach(function(soc) {
		soc.onopen = soc.onerror = soc.onclose = null;
		if(soc.readyState === WebSocket.CONNECTING || soc.readyState === WebSocket.OPEN) {
			soc.close();
		}
	});
	arrHealthCheckSocket = [];
}

function CheckProfileHealth(pProfile, deStatus) {
	var socHealth = new WebSocket("ws://" + pProfile.sendIp + ":" + pProfile.sendPort);
	arrHealthCheckSocket.push(socHealth);
	var bSettled = false;
	var iTimeoutHealth = setTimeout(function() {
		Settle(false);
	}, 3000);
	function Settle(bConnected) {
		if(bSettled) {
			return;
		}
		bSettled = true;
		clearTimeout(iTimeoutHealth);
		deStatus.innerText = bConnected ? oString.strConfigHealthConnected : oString.strConfigHealthUnreachable;
		deStatus.className = "config-health " + (bConnected ? "config-health-ok" : "config-health-bad");
		socHealth.onopen = socHealth.onerror = socHealth.onclose = null;
		if(socHealth.readyState === WebSocket.CONNECTING || socHealth.readyState === WebSocket.OPEN) {
			socHealth.close();
		}
	}
	socHealth.onopen = function() {
		Settle(true);
	};
	socHealth.onerror = function() {
		Settle(false);
	};
	socHealth.onclose = function() {
		Settle(false);
	};
}

function PopulateConfigInputOptions(strSelectedInputId) {
	deConfigInput.innerHTML = "";
	var arrProfile = ProfilesLoad();
	arrInputList.forEach(function(pInput) {
		var bUsed = arrProfile.some(function(pProfile) {
			return pProfile.inputId === pInput.inputId && pInput.inputId !== strConfigEditingInputId;
		});
		if(!bUsed) {
			var deOption = document.createElement("option");
			deOption.value = pInput.inputId;
			deOption.innerText = pInput.inputName;
			if(pInput.inputId === strSelectedInputId) {
				deOption.selected = true;
			}
			deConfigInput.appendChild(deOption);
		}
	});
}

function OpenConfigForm(pProfile) {
	strConfigEditingInputId = pProfile ? pProfile.inputId : null;
	PopulateConfigInputOptions(pProfile ? pProfile.inputId : null);
	deConfigInput.disabled = !!pProfile;
	var pSelectedInput = arrInputList.filter(function(x) {
		return x.inputId === deConfigInput.value;
	})[0];
	// Editing keeps whatever name was already saved (or, for a profile
	// saved before this field existed, falls back to the same default a
	// new one would get). Adding suggests a default the user can still
	// freely rename before saving.
	deConfigName.value = pProfile ? (pProfile.connectionName || DefaultConnectionName(pProfile)) : (pSelectedInput ? DefaultConnectionName(pSelectedInput) : "");
	deConfigIp.value = pProfile ? pProfile.sendIp : "";
	deConfigPort.value = pProfile ? pProfile.sendPort : 41230;
	deConfigMask.value = pProfile ? pProfile.mask : "255.255.255.0";
	deConfigMac.value = pProfile ? pProfile.mac : "";
	deConfigLongClick.value = pProfile ? pProfile.longClick : 1500;
	deConfigInputDirect.checked = pProfile ? pProfile.inputDirect : true;
	deConfigForm.style.display = "";
}

function ValidIPv4(strValue) {
	return typeof strValue === "string" && /^(\d{1,3}\.){3}\d{1,3}$/.test(strValue) && strValue.split(".").every(function(x) {
		return parseInt(x, 10) <= 255;
	});
}

function ValidMac(strValue) {
	return typeof strValue === "string" && /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(strValue);
}

function SaveConfigForm() {
	var pInput = arrInputList.filter(function(x) {
		return x.inputId === deConfigInput.value;
	})[0];
	if(!pInput || !ValidIPv4(deConfigIp.value) || !ValidIPv4(deConfigMask.value) || !ValidMac(deConfigMac.value)) {
		Error(oString.strConfigValidationError);
		return;
	}
	var pProfile = {
		inputId: pInput.inputId,
		inputAppId: pInput.inputAppId,
		inputName: pInput.inputName,
		connectionName: deConfigName.value || DefaultConnectionName(pInput),
		sendIp: deConfigIp.value,
		sendPort: parseInt(deConfigPort.value, 10) || 41230,
		mask: deConfigMask.value,
		mac: deConfigMac.value.toUpperCase(),
		longClick: parseInt(deConfigLongClick.value, 10) || 1500,
		inputDirect: deConfigInputDirect.checked
	};
	var arrProfile = ProfilesLoad().filter(function(x) {
		return x.inputId !== pProfile.inputId;
	});
	arrProfile.push(pProfile);
	ProfilesSave(arrProfile);
	PushBoundInputs(arrProfile);
	RenderConfigList(arrProfile);
}

function DeleteProfile(pProfile) {
	var arrRemaining = ProfilesLoad().filter(function(x) {
		return x.inputId !== pProfile.inputId;
	});
	ProfilesSave(arrRemaining);
	PushBoundInputs(arrRemaining);
	RenderConfigList(arrRemaining);
}

document.getElementById("configAddButton").addEventListener("click", function() {
	OpenConfigForm(null);
});
// Only relevant while adding (editing disables this select outright) -
// re-suggest the default name as the chosen input changes, but only if
// the user hasn't already typed something else over the previous default.
deConfigInput.addEventListener("change", function() {
	var pPrevInput = arrInputList.filter(function(x) {
		return x.inputName + " (Magic Remote)" === deConfigName.value;
	})[0];
	if(!deConfigInput.disabled && (deConfigName.value === "" || pPrevInput)) {
		var pNewInput = arrInputList.filter(function(x) {
			return x.inputId === deConfigInput.value;
		})[0];
		if(pNewInput) {
			deConfigName.value = DefaultConnectionName(pNewInput);
		}
	}
});
document.getElementById("configCancelButton").addEventListener("click", function() {
	RenderConfigList(ProfilesLoad());
});
document.getElementById("configSaveButton").addEventListener("click", function() {
	SaveConfigForm();
});

var pCurrent = {
	dRhoAccelerationTotal: 0,
	dRhoAccelerationNextReset: 0,
	dRawX: 960,
	dRawY: 540,
	dX: 960,
	dY: 540,
	sRoundX: 960,
	sRoundY: 540,
	sLastRoundX: 960,
	sLastRoundY: 540
};

function ResetQuaternion() {
	webOS.service.request("luna://com.webos.service.mrcu", {
		method: "sensor/resetQuaternion",
		onSuccess: function(inResponse) {
			LogIfDebug(oString.strResetQuaternionSuccess);
		},
		onFailure: function (inError) {
			Error(oString.strResetQuaternionFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
		},
	});
}

// function IIR2Initialize(dFrequencyCut, dFrequencySample) {
// 	var dW = Math.tan((Math.PI * dFrequencyCut) / dFrequencySample);
// 	var dW2 = Math.pow(dW, 2);
// 	var d1 = 1 + (Math.SQRT2 * dW) + dW2;
// 	var d2 = 1 - (Math.SQRT2 * dW) + dW2;
// 	return {
// 		dIn0: 0,
// 		dIn1: 0,
// 		dIn2: 0,
// 		dOut0: 0,
// 		dOut1: 0,
// 		dOut2: 0,
// 		dCoefIn0: dW2 / d1,
// 		dCoefIn1: (2 * dW2) / d1,
// 		dCoefIn2: dW2 / d1,
// 		dCoefOut1: (-2 + (2 * dW2)) / d1,
// 		dCoefOut2: d2 / d1
// 	}
// }

// function IIR2Reset(dIn, iir2) {
// 	iir2.dIn0 = dIn;
// 	iir2.dIn1 = dIn;
// 	iir2.dIn2 = dIn;
// 	iir2.dOut0 = dIn;
// 	iir2.dOut1 = dIn;
// 	iir2.dOut2 = dIn;
// }

// function IIR2Calculate(dIn, iir2) {
// 	iir2.dIn2 = iir2.dIn1;
// 	iir2.dIn1 = iir2.dIn0;
// 	iir2.dIn0 = dIn;
// 	iir2.dOut2 = iir2.dOut1;
// 	iir2.dOut1 = iir2.dOut0;
// 	iir2.dOut0 = iir2.dCoefIn0 * iir2.dIn0 + iir2.dCoefIn1 * iir2.dIn1 + iir2.dCoefIn2 * iir2.dIn2 - iir2.dCoefOut1 * iir2.dOut1 - iir2.dCoefOut2 * iir2.dOut2;
// 	return iir2.dOut0;
// }

// function Smooth(dX, dFactor, dSpeed) {
// 	var dExp = Math.exp(dSpeed * dX);
// 	return dFactor * (((dX * (dExp + 1)) / (dExp - 1)) - (2 / dSpeed));
// }

function Smooth2(dX, dFactor, dSpeed, dSize) {
	var dDegree = Math.pow(dX, dSpeed);
	return  (dFactor * dX * dDegree) / (dDegree + dSize);
}

function SubscriptionGetSensorData() {
	webOS.service.request("luna://com.webos.service.mrcu", {
		method: "sensor/getSensorData",
		parameters: arrVersion[0] > 1 ? {
			callbackInterval: 1,
			subscribe: true
		} : {
			callbackInterval: 1,
			subscribe: true,
			sleep: true,
			autoAlign: false
		},
		onSuccess: function(inResponse) {
			switch(inResponse.subscribed) {
				case undefined:
					if(AppVisible() && AppFocus()) {
						if(iCursor == 0) {
							// var pitchX = -Math.atan2(2 * (inResponse.quaternion.q3 * inResponse.quaternion.q1 - inResponse.quaternion.q0 * inResponse.quaternion.q2), 1 - 2 * (qinResponse.quaternion.q1 * inResponse.quaternion.q1 - inResponse.quaternion.q0 * inResponse.quaternion.q0));
							// var pitchZ = -Math.atan2(2 * (inResponse.quaternion.q3 * inResponse.quaternion.q1 - inResponse.quaternion.q0 * inResponse.quaternion.q2), 1 - 2 * (inResponse.quaternion.q1 * inResponse.quaternion.q1 - inResponse.quaternion.q2 * inResponse.quaternion.q2));
							// var pitchY = -Math.asin(2 * (inResponse.quaternion.q3 * inResponse.quaternion.q1 - inResponse.quaternion.q0 * inResponse.quaternion.q2));
							
							var dRho = Math.sqrt(Math.pow(inResponse.gyroscope.z, 2) + Math.pow(inResponse.gyroscope.x, 2));
							if(dRho > 0.04) {
								var dTheta = Math.atan2(inResponse.gyroscope.z, inResponse.gyroscope.x) - Math.atan2(2 * (inResponse.quaternion.q3 * inResponse.quaternion.q1 - inResponse.quaternion.q0 * inResponse.quaternion.q2), 1 - 2 * (inResponse.quaternion.q1 * inResponse.quaternion.q1 - inResponse.quaternion.q0 * inResponse.quaternion.q0));
								var dRhoAcceleration = Smooth2(dRho, 75, 1, 0.5);
								pCurrent.dRhoAccelerationTotal += dRhoAcceleration;
								if(!TestRemoteEvent()) {
									pCurrent.dX += dRhoAcceleration * -Math.sin(dTheta);
									pCurrent.dY += dRhoAcceleration * -Math.cos(dTheta);
									TestLongClick();
									pCurrent.sRoundX = Math.round(pCurrent.dX);
									pCurrent.sRoundY = Math.round(pCurrent.dY);
									if(pCurrent.sLastRoundX != pCurrent.sRoundX || pCurrent.sLastRoundY != pCurrent.sRoundY) {
										SendPositionRelative({
											sX: pCurrent.sRoundX - pCurrent.sLastRoundX,
											sY: pCurrent.sRoundY - pCurrent.sLastRoundY
										});
										pCurrent.sLastRoundX = pCurrent.sRoundX;
										pCurrent.sLastRoundY = pCurrent.sRoundY;
									}
								}
							} else {
								if(pCurrent.dRhoAccelerationTotal > pCurrent.dRhoAccelerationNextReset) {
									ResetQuaternion();
									pCurrent.dRhoAccelerationNextReset += 1000;
								}
							}
						} else {
							pCurrent.dX = inResponse.coordinate.x;
							pCurrent.dY = inResponse.coordinate.y;
							TestLongClick();
							pCurrent.sRoundX = pCurrent.dX;
							pCurrent.sRoundY = pCurrent.dY;
							if(pCurrent.sLastRoundX != pCurrent.sRoundX || pCurrent.sLastRoundY != pCurrent.sRoundY) {
								SendPositionAbsolute({
									usX: pCurrent.sRoundX,
									usY: pCurrent.sRoundY
								});
								pCurrent.sLastRoundX = pCurrent.sRoundX;
								pCurrent.sLastRoundY = pCurrent.sRoundY;
							}
						}
					}
					break;
				case true:
					LogIfDebug(oString.strGetSensorDataSubscribe);
					break;
				default:
					Error(oString.strGetSensorDataFailure);
					break;
				}
		},
		onFailure: function(inError) {
			switch(inError.errorCode) {
				case "1301":
					LogIfDebug(oString.strGetSensorDataFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
					if(arrVersion[0] > 2) {
						document.oneEventListener("cursorStateChange", function(inEvent) {
							if(inEvent.detail.visibility) {
								SubscriptionGetSensorData();
								return true;
							} else {
								return false;
							}
						});
					} else {
						window.oneEventListener("keydown", function(inEvent) {
							switch(inEvent.keyCode) {
								case 0x600:
									SubscriptionGetSensorData();
									return true;
								default:
									return false;
							}
						});
					}
					break;
				default:
					Error(oString.strGetSensorDataFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
					break;
			}
		}
	});
}

function LaunchInput() {
	webOS.service.request("luna://com.webos.applicationManager", {
		method: "launch",
		parameters: {
			id: pActive.inputAppId
		},
		onSuccess: function(inResponse) {
			LogIfDebug(oString.strLaunchSuccess);
		},
		onFailure: function(inError) {
			Error(oString.strLaunchFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
		},
	});
}

function SubscriptionClose() {
	webOS.service.request("luna://" + strAppId + ".service", {
		method: "close",
		parameters: {
			subscribe: true
		},
		onSuccess: function(inResponse) {
			switch(inResponse.subscribed) {
				case undefined:
					window.close();
					break;
				case true:
					LogIfDebug(oString.strCloseSubscribe);
					break;
				default:
					Error(oString.strCloseFailure);
					break;
			}
		},
		onFailure: function(inError) {
			Error(oString.strCloseFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
		},
	});
}

function SubscriptionLog() {
	webOS.service.request("luna://" + strAppId + ".service", {
		method: "log",
		parameters: {
			subscribe: true
		},
		onSuccess: function(inResponse) {
			switch(inResponse.subscribed) {
				case undefined:
					switch(inResponse.log.iType){
						case 0:
							if(inResponse.log.bConsole){
								console.log(inResponse.log.strMessage);
							} else{
								Log(inResponse.log.strMessage);
							}
							break;
						case 1:
							if(inResponse.log.bConsole){
								console.warn(inResponse.log.strMessage);
							} else{
								Warn(inResponse.log.strMessage);
							}
							break;
						case 2:
							if(inResponse.log.bConsole){
								console.error(inResponse.log.strMessage);
							} else{
								Error(inResponse.log.strMessage);
							}
							break;
					}
					break;
				case true:
					LogIfDebug(oString.strLogSubscribe);
					break;
				default:
					Error(oString.strLogFailure);
					break;
			}
		},
		onFailure: function(inError) {
			Error(oString.strLogFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]");
		},
	});
}

var iTimeoutLongClick = 0;
var pLongClick = {
	dX: 0,
	dY: 0
};
var bPositionDownSent = false;
function SetLongClick() {
	if(iTimeoutLongClick) {
		clearTimeout(iTimeoutLongClick);
	}
	iTimeoutLongClick = setTimeout(function() {
		iTimeoutLongClick = 0;
		SendKey({
			usC: 0x02,
			bS: true
		});
		SendKey({
			usC: 0x02,
			bS: false
		});
	}, pActive.longClick);
	pLongClick.dX = pCurrent.dX;
	pLongClick.dY = pCurrent.dY;
}

function TestLongClick() {
	if(!iTimeoutLongClick) {
		return false;
	} else if (Math.sqrt(Math.pow(pCurrent.dX - pLongClick.dX, 2) + Math.pow(pCurrent.dY - pLongClick.dY, 2)) > 3) {
		ResetLongClick();
		return false;
	} else {
		return true;
	}
}

function ResetLongClick() {
	clearTimeout(iTimeoutLongClick);
	iTimeoutLongClick = 0;
	SendKey({
		usC: 0x01,
		bS: true
	});
	bPositionDownSent = true;
}

var iTimeoutRemoteEvent = 0;
var dRhoAccelerationRemoteEvent = 0;
function SetRemoteEvent() {
	if(iTimeoutRemoteEvent) {
		clearTimeout(iTimeoutRemoteEvent);
	}
	iTimeoutRemoteEvent = setTimeout(function() {
		iTimeoutRemoteEvent = 0;
		dRhoAccelerationRemoteEvent = 0;
	}, uiRemoteEvent);
	dRhoAccelerationRemoteEvent = pCurrent.dRhoAccelerationTotal + 50;
}

function TestRemoteEvent() {
	if(!iTimeoutRemoteEvent) {
		return false;
	} else if(pCurrent.dRhoAccelerationTotal > dRhoAccelerationRemoteEvent) {
		ResetRemoteEvent();
		return false;
	} else {
		return true;
	}
}

function ResetRemoteEvent() {
	clearTimeout(iTimeoutRemoteEvent);
	iTimeoutRemoteEvent = 0;
	dRhoAccelerationRemoteEvent = 0;
}

function SubscriptionDomEvent() {
	deVideo.addEventListener("mousedown", function(inEvent) {
		SetLongClick();
		SetRemoteEvent();
	});

	deVideo.addEventListener("mouseup", function(inEvent) {
		if(iTimeoutLongClick) {
			ResetLongClick();
		}
		if(bPositionDownSent) {
			SendKey({
				usC: 0x01,
				bS: false
			});
			bPositionDownSent = false;
		}
		SetRemoteEvent();
	});

	if(arrVersion[0] > 1) {
		deVideo.addEventListener("wheel", function(inEvent) {
			SendWheel({
				sY: inEvent.deltaY
			});
			SetRemoteEvent();
		});
	} else {
		deVideo.addEventListener("mousewheel", function(inEvent) {
			SendWheel({
				sY: inEvent.wheelDeltaY
			});
			SetRemoteEvent();
		});
	}

	document.addEventListener("keydown", function(inEvent) {
		SendKey({
			usC: inEvent.keyCode,
			bS: true
		});
		SetRemoteEvent();
	});

	document.addEventListener("keyup", function(inEvent) {
		SendKey({
			usC: inEvent.keyCode,
			bS: false
		});
		SetRemoteEvent();
	});

	deKeyboard.addEventListener("input", function(inEvent) {
		for(var i = 0; i < deKeyboard.value.length; i++){
			SendUnicode({
				usC: deKeyboard.value.charCodeAt(i)
			});
		}
		deKeyboard.value = "";
	});

	document.addEventListener(arrVersion[0] > 2 ? "visibilitychange" : "webkitvisibilitychange", function(inEvent) {
		if(InputStatus()) {
			if(AppVisible()) {
				Open();
			} else {
				Close();
			}
		}
	});

	window.addEventListener("focus", function(inEvent) {
		if(CursorVisible()) {
			SendVisible({
				bV: true
			});
		}
	});

	window.addEventListener("blur", function(inEvent) {
		if(CursorVisible()) {
			SendVisible({
				bV: false
			});
		}
	});

	if(arrVersion[0] > 2) {
		document.addEventListener("cursorStateChange", function(inEvent) {
			SendVisible({
				bV: CursorVisible()
			});
		});
	} else {
		document.addEventListener("keydown", function(inEvent) {
			switch(inEvent.keyCode) {
				case 0x600:
					CursorVisible = function() {
						return true;
					};
					SendVisible({
						bV: CursorVisible()
					});
					break;
				case 0x601:
					CursorVisible = function() {
						return false;
					};
					SendVisible({
						bV: CursorVisible()
					});
					break;
			}
		});
	}

	deKeyboard.addEventListener("focus", function(inEvent) {
		CursorShowCountIf0();
	});
	deKeyboard.addEventListener("blur", function(inEvent) {
		CursorHideCountIf0();
	});
}

var deScreenOpen = null;
var deScreenShutdown = null;
var iIntervalRetryOpen = 0;
var iTimeoutOpen = 0;
var socClient = null;
function SocketOpened() {};
function SocketClosed() {};
// Picks the SocketOpened/SocketClosed behavior for the active profile -
// previously a compile-time bInputDirect constant, now per-profile at runtime.
function ApplySocketBehavior(bInputDirect) {
	if(bInputDirect) {
		SocketOpened = function() {
			if(iTimeoutOpen) {
				clearTimeout(iTimeoutOpen);
				iTimeoutOpen = 0;
			}
			if(ScreenExist(deScreenOpen)) {
				ScreenCancel(deScreenOpen);
			}
		}
		SocketClosed = function() {
			iTimeoutOpen = setTimeout(function() {
				iTimeoutOpen = 0;
				deScreenOpen = Dialog(oString.strAppTittle, oString.strSocketOpenTimeout, []);
			}, 30000);
		};
	} else {
		SocketOpened = function() {
			if(iTimeoutOpen) {
				clearTimeout(iTimeoutOpen);
				iTimeoutOpen = 0;
			}
			if(iIntervalWakeOnLan) {
				clearInterval(iIntervalWakeOnLan);
				iIntervalWakeOnLan = 0;
			}
			if(ScreenExist(deScreenOpen)) {
				ScreenCancel(deScreenOpen);
			}
		}
		SocketClosed = function() {
			deScreenOpen = Dialog(oString.strAppTittle, oString.strSocketOpen, [
				{
					strName: oString.strSocketOpenStart,
					fAction: function() {
						iIntervalWakeOnLan = startInterval(function() {
							SendWol({
								arrMac: pActive.arrMac
							}, pActive.strBroadcast);
						}, 5000);
						iTimeoutOpen = setTimeout(function() {
							iTimeoutOpen = 0;
							deScreenOpen = Dialog(oString.strAppTittle, oString.strSocketOpenTimeoutWakeOnLanFailure, []);
						}, 30000);
					}
				}
			]);
		};
	}
}
function SocketOpen() {
	socClient = new WebSocket("ws://" + pActive.sendIp + ":" + pActive.sendPort);
	socClient.binaryType = "arraybuffer";
	socClient.onopen = function(e) {
		LogIfDebug(oString.strSocketOpened);
		SocketOpened();
		clearInterval(iIntervalRetryOpen);
		iIntervalRetryOpen = 0;
		if(ScreenExist(deScreenOpen)) {
			ScreenCancel(deScreenOpen);
		}
		CursorHideCountIf0();
		if(CursorVisible() && AppVisible() && AppFocus()) {
			SendVisible({
				bV: true
			});
		}
	};
	socClient.onclose = function(e) {
		LogIfDebug(oString.strSocketClosed);
		if(socClient !== null && !iIntervalRetryOpen) {
			CursorShowCountIf0();
			SocketClosed();
			iIntervalRetryOpen = setInterval(function() {
				if(socClient.readyState === WebSocket.CONNECTING) {
					socClient.close();
				}
				SocketOpen();
			}, 5000);
			SocketOpen();
		}
	};
	socClient.onmessage = function(e) {
		if(e.data instanceof ArrayBuffer) {
			var dwData = new DataView(e.data);
			switch(dwData.getUint8(0)) {
				case 0x01:
					if(ScreenExist(deScreenShutdown)) {
						ScreenCancel(deScreenShutdown);
					} else {
						deScreenShutdown = Dialog(oString.strAppTittle, oString.strShutdownMessage, [
							{
								strName: oString.strShutdownShutdown,
								fAction: function() {
									SendShutdown();
								}
							}, {
								strName: oString.strShutdownAbort,
								fAction: null
							}
						]);
					}
					break;
				case 0x02:
					if(KeyboardVisible()) {
						deKeyboard.blur();
					} else {
						deKeyboard.focus();
					}
					break;
				default:
					Error(oString.strActionUnprocessed);
			}
		} else {
			Log(e.data);
		}
	}
}
function SocketClose() {
	var soc = socClient;
	socClient = null;
	soc.close();
}
function Open() {
	if(socClient !== null) {
		Error(oString.strSocketErrorOpen);
	} else {
		SocketClosed();
		iIntervalRetryOpen = setInterval(function() {
			if(socClient.readyState === WebSocket.CONNECTING) {
				socClient.close();
			}
			SocketOpen();
		}, 5000);
		SocketOpen();
	}
}
function Close() {
	if(socClient === null) {
		Error(oString.strSocketErrorClose);
	} else {
		SocketOpened();
		if(iIntervalRetryOpen) {
			clearInterval(iIntervalRetryOpen);
			iIntervalRetryOpen = 0;
		}
		if(AppVisible() && AppFocus() && CursorVisible()) {
			SendVisible({
				bV: false
			});
		}
		if(ScreenExist(deScreenShutdown)) {
			ScreenCancel(deScreenShutdown);
		}
		if(KeyboardVisible()) {
			deKeyboard.blur();
		}
		SocketClose();
	}
}

function SendWol(mMac, strBroadcast) {
	webOS.service.request("luna://" + strAppId + ".service", {
		method: "wol",
		parameters: {
			mMac: mMac,
			strBroadcast: strBroadcast
		},
		onSuccess: function(inResponse) {
			LogIfDebug(oString.strSendWolSuccess + " [0x" + inResponse.strBuffer + "]@" + strBroadcast + ":9 ", mMac);
		},
		onFailure: function(inError) {
			Error(oString.strSendWolFailure + " [", "(" + typeof inError.errorCode + ")", inError.errorCode, ", ", inError.errorText, "]@" + strBroadcast + ":9 ", mMac);
		}
	});
}

var bufPositionRelative = new ArrayBuffer(5);
var dwPositionRelative = new DataView(bufPositionRelative);
dwPositionRelative.setUint8(0, MessageType.PositionRelative);
function SendPositionRelative(pPositionRelative) {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			dwPositionRelative.setInt16(1, pPositionRelative.sX, true);
			dwPositionRelative.setInt16(3, pPositionRelative.sY, true);
			socClient.send(bufPositionRelative);
			//LogIfDebug(oString.strSendPositionRelativeSuccess + " [0x" + bufPositionRelative.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", pPositionRelative);
		} catch(eError) {
			Error(oString.strSendPositionRelativeFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", pPositionRelative);
		}
	}
}

var bufPositionAbsolute = new ArrayBuffer(5);
var dwPositionAbsolute = new DataView(bufPositionAbsolute);
dwPositionAbsolute.setUint8(0, MessageType.PositionAbsolute);
function SendPositionAbsolute(pPositionAbsolute) {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			dwPositionAbsolute.setUint16(1, pPositionAbsolute.usX, true);
			dwPositionAbsolute.setUint16(3, pPositionAbsolute.usY, true);
			socClient.send(bufPositionAbsolute);
			//LogIfDebug(oString.strSendPositionAbsoluteSuccess + " [0x" + bufPositionAbsolute.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", pPositionAbsolute);
		} catch(eError) {
			Error(oString.strSendPositionAbsoluteFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", pPositionAbsolute);
		}
	}
}

var bufWheel = new ArrayBuffer(3);
var dwWheel = new DataView(bufWheel);
dwWheel.setUint8(0, MessageType.Wheel);
function SendWheel(wWheel) {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			dwWheel.setInt16(1, wWheel.sY, true);
			socClient.send(bufWheel);
			LogIfDebug(oString.strSendWheelSuccess + " [0x" + bufWheel.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", wWheel);
		} catch(eError) {
			Error(oString.strSendWheelFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", wWheel);
		}
	}
}

var bufVisible = new ArrayBuffer(2);
var dwVisible = new DataView(bufVisible);
dwVisible.setUint8(0, MessageType.Visible);
function SendVisible(vVisible) {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			dwVisible.setUint8(1, vVisible.bV);
			socClient.send(bufVisible);
			LogIfDebug(oString.strSendVisibleSuccess + " [0x" + bufVisible.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", vVisible);
		} catch(eError) {
			Error(oString.strSendVisibleFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", vVisible);
		}
	}
}

var bufKey = new ArrayBuffer(4);
var dwKey = new DataView(bufKey);
dwKey.setUint8(0, MessageType.Key);
function SendKey(kKey) {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			dwKey.setUint16(1, kKey.usC, true);
			dwKey.setUint8(3, kKey.bS);
			socClient.send(bufKey);
			LogIfDebug(oString.strSendKeySuccess + " [0x" + bufKey.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", kKey);
		} catch(eError) {
			Error(oString.strSendKeyFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", kKey);
		}
	}
}

var bufUnicode = new ArrayBuffer(3);
var dwUnicode = new DataView(bufUnicode);
dwUnicode.setUint8(0, MessageType.Unicode);
function SendUnicode(kUnicode) {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			dwUnicode.setUint16(1, kUnicode.usC, true);
			socClient.send(bufUnicode);
			LogIfDebug(oString.strSendUnicodeSuccess + " [0x" + bufUnicode.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", kUnicode);
		} catch(eError) {
			Error(oString.strSendUnicodeFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort + " ", kUnicode);
		}
	}
}

var bufShutdown = new ArrayBuffer(1);
var dwShutdown = new DataView(bufShutdown);
dwShutdown.setUint8(0, MessageType.Shutdown);
function SendShutdown() {
	if(socClient !== null && socClient.readyState === WebSocket.OPEN) {
		try {
			socClient.send(bufShutdown);
			LogIfDebug(oString.strSendShutdownSuccess + " [0x" + bufShutdown.toString(16) + "]@" + pActive.sendIp + ":" + pActive.sendPort);
		} catch(eError) {
			Error(oString.strSendShutdownFailure + " [", eError, "]@" + pActive.sendIp + ":" + pActive.sendPort);
		}
	}
}

// The overlay's own keydown listener (SubscriptionDomEvent) only exists
// once a profile has activated, so there was previously no way at all to
// leave this app from the config/health screen (a plain Home-launcher
// open with no active input) short of force-closing it - a floating,
// opaque, fullscreen window with nothing underneath to fall back to.
// webOS's hardware/remote "Back" key is documented as keyCode 461;
// closing the window here lets the OS return to whatever was showing
// before (Home, or the previous input). Registered at top level so it
// works in both config and overlay mode. Unverified against real
// hardware - unlike the card-type default, floating windows may not
// already fall back to system Back-key handling on their own.
document.addEventListener("keydown", function(inEvent) {
	if(inEvent.keyCode === 461) {
		window.close();
	}
});

webOS.service.request("luna://com.webos.service.tv.systemproperty", {
	method: "getSystemInfo",
	parameters: {
		keys: ["sdkVersion"]
	},
	onSuccess: function(inResponse) {
		arrVersion = inResponse.sdkVersion.split(".").map(function(x) {
			return parseInt(x);
		});
		Load();
	},
	onFailure: function(inError) {
		throw new Error(inError.errorText);
	}
});

webOS.service.request("luna://com.webos.settingsservice", {
	method: "getSystemSettings",
	parameters: {
		keys: ["localeInfo"],
		subscribe: true
	},
	onSuccess: function(inResponse) {
		readJson(function(oInfo) {
			oString = oInfo;
			function readJsonLocale(i, arr){
				if(i < arr.length){
					readJson(function(oInfo) {
						if(oInfo !== undefined){
							oString.spread(oInfo);
						}
						readJsonLocale(i + 1, arr);
					}, strPath + "resources/" + arr.slice(0, i + 1).join("/") + "/appstring.json");
				} else {
					Load();
				}
			}
			readJsonLocale(0, inResponse.settings.localeInfo.locales.UI.split("-"));
		}, strPath + "/appstring.json");
	},
	onFailure: function(inError) {
		throw new Error(inError.errorText);
	}
});

var bLoaded = false;
function Load() {
	if(arrVersion !== null && oString !== null && bLoaded === false) {
		bLoaded = true;
		if(arrVersion[0] > 2) {
			AppVisible = function() {
				return document.hidden === false;
			};
		} else {
			AppVisible = function() {
				return document.webkitHidden === false;
			};
		}
		if(arrVersion[0] > 4) {
			CursorHide = function() {
				webOSSystem.setCursor(strPath + "/cursor.png", 0, 0);
			};
			CursorShow = function() {
				webOSSystem.setCursor("default");
			};	
		} else if(arrVersion[0] > 2) {
			CursorHide = function() {
				PalmSystem.setCursor(strPath + "/cursor.png", 0, 0);
			};
			CursorShow = function() {
				PalmSystem.setCursor("default");
			};	
		} else {
			//CursorHide = function() {};
			//CursorShow = function() {};	
		}
		if(arrVersion[0] > 4) {
			CursorVisible = function() {
				return webOSSystem.cursor.visibility === true;
			};
		} else if(arrVersion[0] > 2) {
			CursorVisible = function() {
				return PalmSystem.cursor.visibility === true;
			};
		} else {
			CursorVisible = function() {
				return false;
			};
		}

		SubscriptionLog();
		CleanupLegacyEimDevice();

		// Decides config-screen vs remote-control mode from the launch params
		// service.js attaches when it's the one switching us into a bound
		// input - see LaunchParams. Push the current profile list's inputAppIds
		// every launch too, so service.js's persisted copy stays right even if
		// it was never told (e.g. a fresh install of an older profile set).
		// SubscriptionGetSensorData/SubscriptionDomEvent/SubscriptionClose/LaunchInput
		// only start once ActivateProfile() picks a profile.
		var arrProfile = ProfilesLoad();
		PushBoundInputs(arrProfile);
		var pParams = LaunchParams();
		var pMatch = pParams.magicRemoteAuto === true ? arrProfile.filter(function(pProfile) {
			return pProfile.inputAppId === pParams.inputAppId;
		})[0] : undefined;
		if(pMatch) {
			ActivateProfile(pMatch);
		} else {
			ShowConfig(arrProfile);
		}
		SubscriptionInputStatus();
	}
}
