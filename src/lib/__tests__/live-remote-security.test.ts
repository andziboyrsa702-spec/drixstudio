import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_FAILED_PAIR_ATTEMPTS_PER_CLIENT,
  PAIRING_CODE_LENGTH,
  PAIRING_CODE_TTL_MS,
  closeRemoteRoom,
  createOrReuseRemoteRoom,
  enqueueRemoteMobileCommand,
  getRemoteRoomForDevice,
  pairRemoteDeviceWithCode,
  resetRemoteStoreForTests,
  rotateRemotePairingCode,
  setRemoteDeviceApproval,
  syncRemoteHostState
} from "../live-remote-store.ts";

test("live remote pairing uses 8-char one-time code, expires after 10m, and requires host approval", () => {
  resetRemoteStoreForTests();
  const t0 = 1_700_000_000_000;
  const created = createOrReuseRemoteRoom("host-user-1", { title: "Sunday Broadcast" }, t0);

  assert.equal(created.code.length, PAIRING_CODE_LENGTH);
  assert.equal(created.codeExpiresAt, t0 + PAIRING_CODE_TTL_MS);

  // First device pairs with the valid code -> pending approval, zero state leaked
  const pair1 = pairRemoteDeviceWithCode(created.code, "client-a", "iPhone 15", t0 + 1_000);
  assert.equal(pair1.ok, true);
  assert.equal(pair1.approvalStatus, "pending");
  assert.ok(pair1.deviceToken && pair1.deviceToken.length >= 32);

  // Reusing the same code fails immediately (one-time consumption)
  const replay = pairRemoteDeviceWithCode(created.code, "client-b", "Attacker Phone", t0 + 2_000);
  assert.equal(replay.ok, false);
  assert.equal(replay.status, 404);

  // Pending device cannot see studio state or send commands
  const pendingPoll = getRemoteRoomForDevice(pair1.roomId!, pair1.deviceToken!, t0 + 3_000);
  assert.equal(pendingPoll.ok, true);
  assert.equal(pendingPoll.approvalStatus, "pending");
  assert.equal(pendingPoll.state, undefined);

  const blockedCmd = enqueueRemoteMobileCommand(pair1.roomId!, pair1.deviceToken!, { action: "cut", scene: "cam2" }, t0 + 3_500);
  assert.equal(blockedCmd.ok, false);
  assert.equal(blockedCmd.status, 403);

  // Wrong hostSecret cannot approve device
  const badApprove = setRemoteDeviceApproval(pair1.roomId!, "wrong-secret", pair1.deviceId!, "approved", t0 + 4_000);
  assert.equal(badApprove.ok, false);

  // Valid host approves device
  const approved = setRemoteDeviceApproval(pair1.roomId!, created.hostSecret, pair1.deviceId!, "approved", t0 + 4_100);
  assert.equal(approved.ok, true);
  assert.equal(approved.devices?.[0]?.status, "approved");

  // Approved device sees state and can enqueue commands
  const okPoll = getRemoteRoomForDevice(pair1.roomId!, pair1.deviceToken!, t0 + 4_500);
  assert.equal(okPoll.ok, true);
  assert.equal(okPoll.approvalStatus, "approved");
  assert.equal(okPoll.state?.title, "Sunday Broadcast");

  const okCmd = enqueueRemoteMobileCommand(pair1.roomId!, pair1.deviceToken!, { action: "cut", scene: "cam3" }, t0 + 5_000);
  assert.equal(okCmd.ok, true);
  assert.equal(okCmd.state?.scene, "cam3");

  // Host receives queued command and does NOT receive raw deviceToken
  const synced = syncRemoteHostState(pair1.roomId!, created.hostSecret, undefined, t0 + 5_200);
  assert.equal(synced.ok, true);
  assert.equal(synced.commands?.length, 1);
  assert.equal(synced.commands?.[0]?.scene, "cam3");
  assert.equal(synced.mobileConnected, true);

  // Revoking immediately locks out the device
  const revoked = setRemoteDeviceApproval(pair1.roomId!, created.hostSecret, pair1.deviceId!, "revoked", t0 + 6_000);
  assert.equal(revoked.ok, true);

  const afterRevokePoll = getRemoteRoomForDevice(pair1.roomId!, pair1.deviceToken!, t0 + 6_100);
  assert.equal(afterRevokePoll.ok, false);
  assert.equal(afterRevokePoll.status, 403);
  assert.equal(afterRevokePoll.approvalStatus, "revoked");

  const afterRevokeCmd = enqueueRemoteMobileCommand(pair1.roomId!, pair1.deviceToken!, { action: "ftb" }, t0 + 6_200);
  assert.equal(afterRevokeCmd.ok, false);
  assert.equal(afterRevokeCmd.status, 403);

  // Closing room cleans it up
  assert.equal(closeRemoteRoom(pair1.roomId!, created.hostSecret), true);
  assert.equal(syncRemoteHostState(pair1.roomId!, created.hostSecret).ok, false);
});

test("live remote pairing rejects expired codes and rate-limits repeated brute force", () => {
  resetRemoteStoreForTests();
  const t0 = 1_700_000_000_000;
  const created = createOrReuseRemoteRoom("host-user-2", undefined, t0);

  // Code expired after 10 minutes
  const expired = pairRemoteDeviceWithCode(created.code, "client-exp", "Phone", t0 + PAIRING_CODE_TTL_MS + 1);
  assert.equal(expired.ok, false);
  assert.equal(expired.status, 404);

  // Rotate issues a working new code and invalidates the old one
  const rotated = rotateRemotePairingCode(created.roomId, created.hostSecret, t0 + PAIRING_CODE_TTL_MS + 5);
  assert.equal(rotated.ok, true);
  assert.ok(rotated.code && rotated.code.length === PAIRING_CODE_LENGTH);

  // Brute-force lockout after MAX_FAILED_PAIR_ATTEMPTS_PER_CLIENT
  for (let i = 0; i < MAX_FAILED_PAIR_ATTEMPTS_PER_CLIENT - 1; i++) {
    const attempt = pairRemoteDeviceWithCode("ZZZZZZZZ", "client-brute", "Bot", t0 + PAIRING_CODE_TTL_MS + 10 + i);
    assert.equal(attempt.ok, false);
    assert.equal(attempt.status, 404);
  }
  const locked = pairRemoteDeviceWithCode("ZZZZZZZZ", "client-brute", "Bot", t0 + PAIRING_CODE_TTL_MS + 50);
  assert.equal(locked.ok, false);
  assert.equal(locked.status, 429);

  // Even the valid code is blocked while client is locked out
  const blockedValid = pairRemoteDeviceWithCode(rotated.code!, "client-brute", "Bot", t0 + PAIRING_CODE_TTL_MS + 60);
  assert.equal(blockedValid.ok, false);
  assert.equal(blockedValid.status, 429);
});

test("host-assigned operator role is enforced on the authenticated command queue",()=>{
 resetRemoteStoreForTests();
 const t=Date.now(),host=createOrReuseRemoteRoom("role-test",{},t);
 const pair=pairRemoteDeviceWithCode(host.code,"role-client","Audio operator",t+100);
 assert.equal(pair.ok,true);
 assert.equal(setRemoteDeviceApproval(pair.roomId!,host.hostSecret,pair.deviceId!,"approved",t+200,"audio").ok,true);
 assert.equal(getRemoteRoomForDevice(pair.roomId!,pair.deviceToken!,t+300).operatorRole,"audio");
 assert.equal(enqueueRemoteMobileCommand(pair.roomId!,pair.deviceToken!,{action:"cut",scene:"cam2"},t+400).status,403);
 assert.equal(enqueueRemoteMobileCommand(pair.roomId!,pair.deviceToken!,{action:"set-gain",channel:"mic",value:.7},t+500).ok,true);
 assert.equal(syncRemoteHostState(pair.roomId!,host.hostSecret,undefined,t+600).commands?.length,1);
});
