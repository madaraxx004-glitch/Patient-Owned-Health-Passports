/** @format */

import { describe, it, expect, beforeEach } from "vitest";
import {
  stringAsciiCV,
  uintCV,
  principalCV,
  optionalCV,
  listCV,
} from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_PATIENT = 101;
const ERR_INVALID_PROVIDER = 102;
const ERR_INVALID_RECORD_ID = 103;
const ERR_INVALID_ACCESS_TYPE = 104;
const ERR_INVALID_EXPIRY = 105;
const ERR_ACCESS_ALREADY_GRANTED = 106;
const ERR_ACCESS_NOT_FOUND = 107;
const ERR_ACCESS_EXPIRED = 108;
const ERR_INVALID_CONDITION = 109;
const ERR_INVALID_SESSION_ID = 110;
const ERR_INVALID_TIMESTAMP = 111;
const ERR_PATIENT_NOT_REGISTERED = 112;
const ERR_PROVIDER_NOT_VERIFIED = 113;
const ERR_INVALID_GRANULARITY = 114;
const ERR_MAX_ACCESSES_EXCEEDED = 115;
const ERR_INVALID_UPDATE_PARAM = 116;
const ERR_AUTHORITY_NOT_SET = 117;
const ERR_INVALID_ACCESS_LEVEL = 118;
const ERR_INVALID_LOCATION = 119;
const ERR_INVALID_PURPOSE = 120;
const ERR_INVALID_STATUS = 121;

interface AccessGrant {
  accessType: string;
  expiry: number;
  grantTimestamp: number;
  conditions: string[];
  sessionId: number | null;
  granularity: string;
  accessLevel: number;
  locationRestriction: string | null;
  purpose: string;
  status: boolean;
}

interface AccessLog {
  patient: string;
  provider: string;
  recordId: number;
  action: string;
  timestamp: number;
  success: boolean;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class AccessControlMock {
  state: {
    nextAccessId: number;
    maxAccesses: number;
    authorityContract: string | null;
    accessGrants: Map<string, AccessGrant>;
    accessLogs: Map<number, AccessLog>;
    patientAccessCount: Map<string, number>;
  } = {
    nextAccessId: 0,
    maxAccesses: 10000,
    authorityContract: null,
    accessGrants: new Map(),
    accessLogs: new Map(),
    patientAccessCount: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1PATIENT";

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextAccessId: 0,
      maxAccesses: 10000,
      authorityContract: null,
      accessGrants: new Map(),
      accessLogs: new Map(),
      patientAccessCount: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1PATIENT";
  }

  private makeKey(patient: string, provider: string, recordId: number): string {
    return `${patient}-${provider}-${recordId}`;
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: ERR_NOT_AUTHORIZED };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: ERR_AUTHORITY_NOT_SET };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  grantAccess(
    provider: string,
    recordId: number,
    accessType: string,
    expiry: number,
    conditions: string[],
    sessionId: number | null,
    granularity: string,
    accessLevel: number,
    locationRestriction: string | null,
    purpose: string
  ): Result<boolean> {
    const patient = this.caller;
    const key = this.makeKey(patient, provider, recordId);
    const count = this.state.patientAccessCount.get(patient) || 0;
    if (count >= this.state.maxAccesses)
      return { ok: false, value: ERR_MAX_ACCESSES_EXCEEDED };
    if (patient === "SP000000000000000000002Q6VF78")
      return { ok: false, value: ERR_INVALID_PATIENT };
    if (provider === "SP000000000000000000002Q6VF78")
      return { ok: false, value: ERR_INVALID_PROVIDER };
    if (recordId <= 0) return { ok: false, value: ERR_INVALID_RECORD_ID };
    if (!["read", "write", "share"].includes(accessType))
      return { ok: false, value: ERR_INVALID_ACCESS_TYPE };
    if (expiry <= this.blockHeight)
      return { ok: false, value: ERR_INVALID_EXPIRY };
    if (conditions.length > 5)
      return { ok: false, value: ERR_INVALID_CONDITION };
    if (sessionId !== null && sessionId <= 0)
      return { ok: false, value: ERR_INVALID_SESSION_ID };
    if (!["full", "partial", "summary"].includes(granularity))
      return { ok: false, value: ERR_INVALID_GRANULARITY };
    if (accessLevel > 5) return { ok: false, value: ERR_INVALID_ACCESS_LEVEL };
    if (locationRestriction !== null && locationRestriction.length > 100)
      return { ok: false, value: ERR_INVALID_LOCATION };
    if (purpose.length > 50) return { ok: false, value: ERR_INVALID_PURPOSE };
    if (this.state.accessGrants.has(key))
      return { ok: false, value: ERR_ACCESS_ALREADY_GRANTED };

    this.state.accessGrants.set(key, {
      accessType,
      expiry,
      grantTimestamp: this.blockHeight,
      conditions,
      sessionId,
      granularity,
      accessLevel,
      locationRestriction,
      purpose,
      status: true,
    });
    this.state.accessLogs.set(this.state.nextAccessId, {
      patient,
      provider,
      recordId,
      action: "grant",
      timestamp: this.blockHeight,
      success: true,
    });
    this.state.patientAccessCount.set(patient, count + 1);
    this.state.nextAccessId++;
    return { ok: true, value: true };
  }

  revokeAccess(provider: string, recordId: number): Result<boolean> {
    const patient = this.caller;
    const key = this.makeKey(patient, provider, recordId);
    if (patient === "SP000000000000000000002Q6VF78")
      return { ok: false, value: ERR_INVALID_PATIENT };
    if (provider === "SP000000000000000000002Q6VF78")
      return { ok: false, value: ERR_INVALID_PROVIDER };
    if (recordId <= 0) return { ok: false, value: ERR_INVALID_RECORD_ID };
    const grant = this.state.accessGrants.get(key);
    if (!grant) return { ok: false, value: ERR_ACCESS_NOT_FOUND };

    this.state.accessGrants.set(key, { ...grant, status: false });
    this.state.accessLogs.set(this.state.nextAccessId, {
      patient,
      provider,
      recordId,
      action: "revoke",
      timestamp: this.blockHeight,
      success: true,
    });
    this.state.nextAccessId++;
    return { ok: true, value: true };
  }

  checkAccess(
    patient: string,
    provider: string,
    recordId: number
  ): Result<boolean> {
    const key = this.makeKey(patient, provider, recordId);
    const grant = this.state.accessGrants.get(key);
    if (!grant) return { ok: false, value: ERR_ACCESS_NOT_FOUND };
    if (!grant.status || this.blockHeight >= grant.expiry)
      return { ok: false, value: ERR_ACCESS_EXPIRED };
    return { ok: true, value: true };
  }
}

describe("AccessControl", () => {
  let contract: AccessControlMock;

  beforeEach(() => {
    contract = new AccessControlMock();
    contract.reset();
  });

  it("grants access successfully", () => {
    const result = contract.grantAccess(
      "ST2PROVIDER",
      1,
      "read",
      100,
      ["condition1"],
      null,
      "full",
      3,
      null,
      "telemedicine"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const grant = contract.state.accessGrants.get("ST1PATIENT-ST2PROVIDER-1");
    expect(grant?.accessType).toBe("read");
    expect(grant?.expiry).toBe(100);
    expect(grant?.granularity).toBe("full");
    expect(grant?.status).toBe(true);
    expect(contract.state.patientAccessCount.get("ST1PATIENT")).toBe(1);
  });

  it("rejects duplicate grant", () => {
    contract.grantAccess(
      "ST2PROVIDER",
      1,
      "read",
      100,
      [],
      null,
      "full",
      1,
      null,
      "consult"
    );
    const result = contract.grantAccess(
      "ST2PROVIDER",
      1,
      "write",
      200,
      [],
      null,
      "partial",
      2,
      null,
      "update"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ACCESS_ALREADY_GRANTED);
  });

  it("revokes access successfully", () => {
    contract.grantAccess(
      "ST2PROVIDER",
      1,
      "read",
      100,
      [],
      null,
      "full",
      1,
      null,
      "consult"
    );
    const result = contract.revokeAccess("ST2PROVIDER", 1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const grant = contract.state.accessGrants.get("ST1PATIENT-ST2PROVIDER-1");
    expect(grant?.status).toBe(false);
  });

  it("checks access successfully", () => {
    contract.grantAccess(
      "ST2PROVIDER",
      1,
      "read",
      100,
      [],
      null,
      "full",
      1,
      null,
      "consult"
    );
    const result = contract.checkAccess("ST1PATIENT", "ST2PROVIDER", 1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
  });

  it("rejects expired access", () => {
    contract.grantAccess(
      "ST2PROVIDER",
      1,
      "read",
      10,
      [],
      null,
      "full",
      1,
      null,
      "consult"
    );
    contract.blockHeight = 20;
    const result = contract.checkAccess("ST1PATIENT", "ST2PROVIDER", 1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ACCESS_EXPIRED);
  });

  it("rejects invalid access type", () => {
    const result = contract.grantAccess(
      "ST2PROVIDER",
      1,
      "invalid",
      100,
      [],
      null,
      "full",
      1,
      null,
      "consult"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_ACCESS_TYPE);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST3AUTH");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST3AUTH");
  });

  it("rejects invalid authority principal", () => {
    const result = contract.setAuthorityContract(
      "SP000000000000000000002Q6VF78"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("uses Clarity types in parameters", () => {
    const typ = stringAsciiCV("read");
    const expiry = uintCV(100);
    const conds = listCV([stringAsciiCV("cond1")]);
    const sid = optionalCV(uintCV(1));
    const gran = stringAsciiCV("full");
    const level = uintCV(3);
    const loc = optionalCV(stringAsciiCV("loc"));
    const purp = stringAsciiCV("telemedicine");
    expect(typ.value).toBe("read");
    expect(expiry.value).toEqual(BigInt(100));
    expect(conds.value[0].value).toBe("cond1");
    expect(sid.value.value).toEqual(BigInt(1));
    expect(gran.value).toBe("full");
    expect(level.value).toEqual(BigInt(3));
    expect(loc.value.value).toBe("loc");
    expect(purp.value).toBe("telemedicine");
  });
});
