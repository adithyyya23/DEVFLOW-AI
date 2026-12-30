
import shutil
import zipfile
from pathlib import Path, PurePosixPath
from uuid import uuid4

UPLOAD_DIRECTORY = Path("uploads").resolve()

MAX_ARCHIVE_SIZE = 50 * 1024 * 1024  # 50 MB
MAX_EXTRACTED_SIZE = 200 * 1024 * 1024  # 200 MB
MAX_FILES = 5000


def extract_repository(archive_path: str) -> str:
    archive = Path(archive_path)

    if not archive.is_file():
        raise ValueError("Uploaded ZIP file does not exist.")

    if archive.stat().st_size > MAX_ARCHIVE_SIZE:
        raise ValueError("ZIP file exceeds the 50 MB upload limit.")

    UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)

    destination = UPLOAD_DIRECTORY / str(uuid4())
    destination.mkdir(parents=True, exist_ok=False)

    try:
        with zipfile.ZipFile(archive, "r") as zip_ref:
            members = zip_ref.infolist()

            if len(members) > MAX_FILES:
                raise ValueError("ZIP contains too many files.")

            total_size = 0

            for member in members:
                # Normalize Windows and Unix ZIP paths.
                normalized_name = member.filename.replace("\\", "/")
                member_path = PurePosixPath(normalized_name)

                if (
                    member_path.is_absolute()
                    or ".." in member_path.parts
                    or (member_path.parts and ":" in member_path.parts[0])
                ):
                    raise ValueError("ZIP contains an unsafe file path.")

                if member.is_dir():
                    continue

                total_size += member.file_size

                if total_size > MAX_EXTRACTED_SIZE:
                    raise ValueError("Extracted repository exceeds 200 MB.")

                if member.file_size > 0:
                    compression_ratio = (
                        member.file_size / max(member.compress_size, 1)
                    )

                    if compression_ratio > 1000:
                        raise ValueError(
                            "ZIP contains a suspicious compression ratio."
                        )

            extracted_size = 0

            for member in members:
                normalized_name = member.filename.replace("\\", "/")
                member_path = PurePosixPath(normalized_name)

                target = destination.joinpath(*member_path.parts).resolve()

                if not target.is_relative_to(destination):
                    raise ValueError("ZIP contains an unsafe file path.")

                if member.is_dir():
                    target.mkdir(parents=True, exist_ok=True)
                    continue

                target.parent.mkdir(parents=True, exist_ok=True)

                with zip_ref.open(member) as source:
                    with target.open("wb") as output:
                        while True:
                            chunk = source.read(1024 * 1024)

                            if not chunk:
                                break

                            extracted_size += len(chunk)

                            if extracted_size > MAX_EXTRACTED_SIZE:
                                raise ValueError(
                                    "Extracted repository exceeds 200 MB."
                                )

                            output.write(chunk)

        # Keep the extracted repository for future analysis.
        return str(destination)

    except ValueError:
        shutil.rmtree(destination, ignore_errors=True)
        raise

    except Exception as error:
        shutil.rmtree(destination, ignore_errors=True)

        raise ValueError(
            "Could not safely extract the uploaded ZIP file."
        ) from error
