from conftest import install_voice
from tts_sidecar.voices import list_voices, valid_voice_id, voice_files


def test_a_voice_is_listed_only_when_both_files_are_there(voices):
    install_voice(voices, "en_US-lessac-medium")
    (voices / "en_US-amy-medium.onnx").write_bytes(b"model only")
    (voices / "en_US-ryan-medium.onnx.json.part").write_text("{}")
    assert [v["id"] for v in list_voices(voices)] == ["en_US-lessac-medium"]


def test_language_quality_and_rate_come_from_the_voice_settings(voices):
    install_voice(voices, "de_DE-thorsten-medium", language="de_DE")
    assert list_voices(voices) == [{"id": "de_DE-thorsten-medium", "language": "de_DE", "quality": "medium", "sample_rate": 22050}]


def test_unreadable_settings_fall_back_to_the_id(voices):
    (voices / "it_IT-paola-medium.onnx").write_bytes(b"model")
    (voices / "it_IT-paola-medium.onnx.json").write_text("not json")
    assert list_voices(voices)[0]["language"] == "it_IT"


def test_a_missing_folder_has_no_voices(tmp_path):
    assert list_voices(tmp_path / "nowhere") == []


def test_voice_ids_cannot_leave_the_folder():
    assert valid_voice_id("en_US-lessac-medium")
    assert not valid_voice_id("../secret")
    assert not valid_voice_id("a/b")
    assert not valid_voice_id("")
    assert not valid_voice_id("x" * 101)


def test_voice_files_are_none_when_absent(voices):
    install_voice(voices, "en_US-lessac-medium")
    assert voice_files(voices, "en_US-lessac-medium") == (voices / "en_US-lessac-medium.onnx", voices / "en_US-lessac-medium.onnx.json")
    assert voice_files(voices, "en_US-amy-medium") is None
