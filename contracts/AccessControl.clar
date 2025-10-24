(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-PATIENT u101)
(define-constant ERR-INVALID-PROVIDER u102)
(define-constant ERR-INVALID-RECORD-ID u103)
(define-constant ERR-INVALID-ACCESS-TYPE u104)
(define-constant ERR-INVALID-EXPIRY u105)
(define-constant ERR-ACCESS-ALREADY-GRANTED u106)
(define-constant ERR-ACCESS-NOT-FOUND u107)
(define-constant ERR-ACCESS-EXPIRED u108)
(define-constant ERR-INVALID-CONDITION u109)
(define-constant ERR-INVALID-SESSION-ID u110)
(define-constant ERR-INVALID-TIMESTAMP u111)
(define-constant ERR-PATIENT-NOT-REGISTERED u112)
(define-constant ERR-PROVIDER-NOT-VERIFIED u113)
(define-constant ERR-INVALID-GRANULARITY u114)
(define-constant ERR-MAX-ACCESSES-EXCEEDED u115)
(define-constant ERR-INVALID-UPDATE-PARAM u116)
(define-constant ERR-AUTHORITY-NOT-SET u117)
(define-constant ERR-INVALID-ACCESS-LEVEL u118)
(define-constant ERR-INVALID-LOCATION u119)
(define-constant ERR-INVALID-PURPOSE u120)
(define-constant ERR-INVALID-STATUS u121)

(define-data-var next-access-id uint u0)
(define-data-var max-accesses uint u10000)
(define-data-var authority-contract (optional principal) none)

(define-map access-grants
  { patient: principal, provider: principal, record-id: uint }
  {
    access-type: (string-ascii 20),
    expiry: uint,
    grant-timestamp: uint,
    conditions: (list 5 (string-ascii 50)),
    session-id: (optional uint),
    granularity: (string-ascii 20),
    access-level: uint,
    location-restriction: (optional (string-ascii 100)),
    purpose: (string-ascii 50),
    status: bool
  }
)

(define-map access-logs
  uint
  {
    patient: principal,
    provider: principal,
    record-id: uint,
    action: (string-ascii 20),
    timestamp: uint,
    success: bool
  }
)

(define-map patient-access-count principal uint)

(define-read-only (get-access-grant (patient principal) (provider principal) (record-id uint))
  (map-get? access-grants { patient: patient, provider: provider, record-id: record-id })
)

(define-read-only (get-access-log (log-id uint))
  (map-get? access-logs log-id)
)

(define-read-only (get-patient-access-count (patient principal))
  (default-to u0 (map-get? patient-access-count patient))
)

(define-private (validate-principal (p principal))
  (ok (not (is-eq p 'SP000000000000000000002Q6VF78)))
)

(define-private (validate-patient (patient principal))
  (try! (validate-principal patient))
  (ok true)
)

(define-private (validate-provider (provider principal))
  (try! (validate-principal provider))
  (ok true)
)

(define-private (validate-record-id (id uint))
  (if (> id u0) (ok true) (err ERR-INVALID-RECORD-ID))
)

(define-private (validate-access-type (typ (string-ascii 20)))
  (if (or (is-eq typ "read") (is-eq typ "write") (is-eq typ "share")) (ok true) (err ERR-INVALID-ACCESS-TYPE))
)

(define-private (validate-expiry (expiry uint))
  (if (> expiry block-height) (ok true) (err ERR-INVALID-EXPIRY))
)

(define-private (validate-conditions (conds (list 5 (string-ascii 50))))
  (if (<= (len conds) u5) (ok true) (err ERR-INVALID-CONDITION))
)

(define-private (validate-session-id (sid (optional uint)))
  (match sid s (if (> s u0) (ok true) (err ERR-INVALID-SESSION-ID)) (ok true))
)

(define-private (validate-granularity (gran (string-ascii 20)))
  (if (or (is-eq gran "full") (is-eq gran "partial") (is-eq gran "summary")) (ok true) (err ERR-INVALID-GRANULARITY))
)

(define-private (validate-access-level (level uint))
  (if (<= level u5) (ok true) (err ERR-INVALID-ACCESS-LEVEL))
)

(define-private (validate-location (loc (optional (string-ascii 100))))
  (match loc l (if (<= (len l) u100) (ok true) (err ERR-INVALID-LOCATION)) (ok true))
)

(define-private (validate-purpose (purp (string-ascii 50)))
  (if (<= (len purp) u50) (ok true) (err ERR-INVALID-PURPOSE))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (grant-access
  (provider principal)
  (record-id uint)
  (access-type (string-ascii 20))
  (expiry uint)
  (conditions (list 5 (string-ascii 50)))
  (session-id (optional uint))
  (granularity (string-ascii 20))
  (access-level uint)
  (location-restriction (optional (string-ascii 100)))
  (purpose (string-ascii 50))
)
  (let ((patient tx-sender)
        (key { patient: patient, provider: provider, record-id: record-id })
        (count (get-patient-access-count patient))
        (next-id (var-get next-access-id)))
    (asserts! (< count (var-get max-accesses)) (err ERR-MAX-ACCESSES-EXCEEDED))
    (try! (validate-patient patient))
    (try! (validate-provider provider))
    (try! (validate-record-id record-id))
    (try! (validate-access-type access-type))
    (try! (validate-expiry expiry))
    (try! (validate-conditions conditions))
    (try! (validate-session-id session-id))
    (try! (validate-granularity granularity))
    (try! (validate-access-level access-level))
    (try! (validate-location location-restriction))
    (try! (validate-purpose purpose))
    (asserts! (is-none (map-get? access-grants key)) (err ERR-ACCESS-ALREADY-GRANTED))
    (map-set access-grants key
      {
        access-type: access-type,
        expiry: expiry,
        grant-timestamp: block-height,
        conditions: conditions,
        session-id: session-id,
        granularity: granularity,
        access-level: access-level,
        location-restriction: location-restriction,
        purpose: purpose,
        status: true
      }
    )
    (map-set access-logs next-id
      {
        patient: patient,
        provider: provider,
        record-id: record-id,
        action: "grant",
        timestamp: block-height,
        success: true
      }
    )
    (map-set patient-access-count patient (+ count u1))
    (var-set next-access-id (+ next-id u1))
    (print { event: "access-granted", patient: patient, provider: provider, record-id: record-id })
    (ok true)
  )
)

(define-public (revoke-access (provider principal) (record-id uint))
  (let ((patient tx-sender)
        (key { patient: patient, provider: provider, record-id: record-id })
        (next-id (var-get next-access-id)))
    (try! (validate-patient patient))
    (try! (validate-provider provider))
    (try! (validate-record-id record-id))
    (match (map-get? access-grants key)
      grant
      (begin
        (map-set access-grants key (merge grant { status: false }))
        (map-set access-logs next-id
          {
            patient: patient,
            provider: provider,
            record-id: record-id,
            action: "revoke",
            timestamp: block-height,
            success: true
          }
        )
        (var-set next-access-id (+ next-id u1))
        (print { event: "access-revoked", patient: patient, provider: provider, record-id: record-id })
        (ok true)
      )
      (err ERR-ACCESS-NOT-FOUND)
    )
  )
)

(define-public (check-access (patient principal) (provider principal) (record-id uint))
  (let ((key { patient: patient, provider: provider, record-id: record-id }))
    (match (map-get? access-grants key)
      grant
      (if (and (get status grant) (< block-height (get expiry grant)))
        (ok true)
        (err ERR-ACCESS-EXPIRED)
      )
      (err ERR-ACCESS-NOT-FOUND)
    )
  )
)