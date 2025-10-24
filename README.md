# 🩺 Patient-Owned Health Passports

Welcome to a revolutionary blockchain-based solution for patient-controlled health data! This project empowers patients to own and manage their health records as digital passports on the Stacks blockchain, enabling seamless telemedicine consultations across international borders while ensuring privacy, security, and interoperability.

## ✨ Features

🛡️ Patient-owned data with full control over sharing and access  
🌍 Cross-border compatibility for telemedicine without data silos  
🔒 Encrypted record storage with immutable audit trails  
👩‍⚕️ Verified healthcare provider access for secure consultations  
📱 Easy consent management and revocation  
🔄 Interoperable with global health standards (e.g., FHIR-inspired data formats)  
📊 Immutable logging of all interactions for compliance and disputes  
🚀 Incentive mechanisms for data sharing in research (optional token rewards)  

## 🛠 How It Works

**For Patients**  
- Register your identity and create a health passport.  
- Upload encrypted health records (e.g., medical history, lab results) as hashes or off-chain references.  
- Grant granular access to doctors or clinics via smart contracts.  
- Participate in telemedicine sessions with real-time consent verification.  
- Revoke access or update records anytime, with all changes timestamped immutably.  

**For Healthcare Providers**  
- Verify your credentials to join the network.  
- Request access to a patient's health passport for consultations.  
- Access only approved data during sessions, with automatic logging.  
- Conduct cross-border telemedicine without worrying about data privacy laws, as patients control consent.  

**For Regulators/Researchers**  
- View anonymized audit logs for compliance checks.  
- Request aggregated data for research with patient opt-in incentives.  

This system solves real-world problems like fragmented health records, privacy breaches in cross-border care, and delays in telemedicine due to incompatible systems. By leveraging blockchain, it ensures data integrity, reduces administrative burdens, and promotes patient empowerment in global healthcare.

## 📜 Smart Contracts

This project involves 8 smart contracts written in Clarity to handle various aspects of the health passport ecosystem:  

1. **PatientRegistry.clar**: Manages patient registration, identity verification, and passport creation.  
2. **HealthRecordStorage.clar**: Stores encrypted hashes of health data and metadata (e.g., timestamps, categories).  
3. **AccessControl.clar**: Handles granting, revoking, and checking permissions for data access.  
4. **ProviderVerification.clar**: Verifies and registers healthcare providers with credential proofs.  
5. **ConsentManagement.clar**: Tracks patient consents for specific data shares or sessions.  
6. **TelemedicineSession.clar**: Logs and facilitates secure telemedicine interactions with session IDs.  
7. **AuditLog.clar**: Maintains an immutable log of all actions for transparency and compliance.  
8. **IncentiveToken.clar**: Issues tokens to reward patients for sharing anonymized data in research (using STX or custom fungible tokens).  