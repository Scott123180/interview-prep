import io
import json

from tts_sidecar.__main__ import main


def test_missing_piper_reports_not_installed_and_exits_3(tmp_path):
    out = io.StringIO()
    code = main(["--voices-dir", str(tmp_path)], out=out, stdin=io.StringIO(""), find_spec=lambda _name: None)
    assert code == 3
    event = json.loads(out.getvalue().splitlines()[0])
    assert (event["event"], event["kind"]) == ("error", "not_installed")


def test_prints_the_listening_port_and_stops_when_stdin_closes(tmp_path):
    out = io.StringIO()
    code = main(["--voices-dir", str(tmp_path), "--port", "0"], out=out, stdin=io.StringIO(""), find_spec=lambda _n: object())
    assert code == 0
    event = json.loads(out.getvalue().splitlines()[0])
    assert event["event"] == "listening" and event["port"] > 0
