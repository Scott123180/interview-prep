import io
import json

from stt_sidecar.__main__ import main
from stt_sidecar.preload import preload_nvidia_libs


def test_missing_faster_whisper_reports_not_installed_and_exits_3():
    out = io.StringIO()
    code = main(["--model", "small"], out=out, stdin=io.StringIO(""), find_spec=lambda _name: None)
    assert code == 3
    event = json.loads(out.getvalue().splitlines()[0])
    assert event["event"] == "error"
    assert event["kind"] == "not_installed"


def test_prints_the_listening_port_and_stops_when_stdin_closes():
    out = io.StringIO()
    code = main(["--model", "tiny", "--device", "cpu", "--port", "0"], out=out, stdin=io.StringIO(""), find_spec=lambda _n: object())
    assert code == 0
    event = json.loads(out.getvalue().splitlines()[0])
    assert event["event"] == "listening"
    assert isinstance(event["port"], int) and event["port"] > 0


def test_preload_is_a_no_op_without_nvidia_packages(tmp_path):
    loaded = []
    preload_nvidia_libs(roots=[], load=loaded.append)
    assert loaded == []


def test_preload_loads_every_shared_library_under_nvidia_lib_folders(tmp_path):
    lib = tmp_path / "cublas" / "lib"
    lib.mkdir(parents=True)
    (lib / "libcublas.so.12").write_bytes(b"")
    (lib / "README.txt").write_text("not a library")
    loaded = []
    preload_nvidia_libs(roots=[str(tmp_path)], load=loaded.append)
    assert loaded == [str(lib / "libcublas.so.12")]
