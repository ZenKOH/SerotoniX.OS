import unittest

from app.main import RECORDS, classify_verification, create_record, validate_payload


def valid_payload():
    return {
        "participant_id": "SX-1042",
        "protocol_version": "SX-P01 v1.3",
        "scheduled_minutes": 20,
        "delivered_minutes": 19.5,
        "interruptions": 1,
        "response_quality": 91,
        "comfort": 4,
        "simulation_only": True,
    }


class ResearchApiTests(unittest.TestCase):
    def setUp(self):
        RECORDS.clear()

    def test_verified_record_has_hash(self):
        record = create_record(valid_payload())
        self.assertEqual(record.verification, "Verified")
        self.assertEqual(len(record.integrity_hash), 64)

    def test_incomplete_record_is_flagged(self):
        payload = valid_payload()
        payload.update(delivered_minutes=8, response_quality=55, comfort=2)
        self.assertEqual(classify_verification(payload), "Incomplete")

    def test_non_simulated_payload_is_rejected(self):
        payload = valid_payload()
        payload["simulation_only"] = False
        self.assertIn("simulation_only must be true", validate_payload(payload))


if __name__ == "__main__":
    unittest.main()
