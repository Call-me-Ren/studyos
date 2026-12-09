// Web Worker for running Python code safely via Pyodide in the browser.

let pyodideReadyPromise = null;

async function ensurePyodide() {
  if (!pyodideReadyPromise) {
    importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js");
    pyodideReadyPromise = loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/",
    });
  }
  return pyodideReadyPromise;
}

self.onmessage = async (event) => {
  const { runId, code, testCases = [] } = event.data || {};
  try {
    const pyodide = await ensurePyodide();
    pyodide.globals.set("__studyos_user_code", String(code || ""));
    pyodide.globals.set("__studyos_tests_json", JSON.stringify(testCases));

    const rawResult = await pyodide.runPythonAsync(`
import io, json, sys, traceback

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _stdout_buf, _stderr_buf

_ns = {}
_runtime_error = None
_test_results = []

try:
    exec(__studyos_user_code, _ns, _ns)
except Exception:
    _runtime_error = traceback.format_exc()

if _runtime_error is None:
    _tests = json.loads(__studyos_tests_json)
    for _tc in _tests:
        _tid = _tc.get("id", "")
        _acode = _tc.get("assertionCode", "")
        try:
            exec(_acode, _ns, _ns)
            _test_results.append({"id": _tid, "passed": True, "error": None})
        except AssertionError as _ae:
            _msg = str(_ae).strip() or "Assertion failed"
            _test_results.append({"id": _tid, "passed": False, "error": _msg})
        except Exception:
            _test_results.append({"id": _tid, "passed": False, "error": traceback.format_exc()})

sys.stdout, sys.stderr = _old_out, _old_err
json.dumps({
    "stdout": _stdout_buf.getvalue(),
    "stderr": _stderr_buf.getvalue(),
    "runtimeError": _runtime_error,
    "testResults": _test_results,
})
`);

    const parsed = JSON.parse(rawResult);
    self.postMessage({
      runId,
      ok: !parsed.runtimeError,
      stdout: parsed.stdout || "",
      stderr: parsed.stderr || "",
      runtimeError: parsed.runtimeError || null,
      testResults: parsed.testResults || [],
    });
  } catch (err) {
    self.postMessage({
      runId,
      ok: false,
      stdout: "",
      stderr: "",
      runtimeError: err instanceof Error ? err.message : String(err),
      testResults: [],
    });
  }
};
