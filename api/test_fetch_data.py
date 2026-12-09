from pathlib import Path

from fetch_data import PRIVATE_FILES, missing_files


def test_missing_files_lists_only_names_not_on_disk(tmp_path: Path) -> None:
    (tmp_path / "data").mkdir()
    (tmp_path / "data" / "a.csv").write_text("x", encoding="utf-8")

    assert missing_files(["data/a.csv", "data/b.csv"], tmp_path) == ["data/b.csv"]


def test_nothing_missing_when_every_file_is_present(tmp_path: Path) -> None:
    for name in ["data/a.csv", "ml/b.txt"]:
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_text("x", encoding="utf-8")

    assert missing_files(["data/a.csv", "ml/b.txt"], tmp_path) == []


def test_private_files_are_repo_relative_and_not_absolute() -> None:
    assert all(not Path(name).is_absolute() and ".." not in Path(name).parts for name in PRIVATE_FILES)
