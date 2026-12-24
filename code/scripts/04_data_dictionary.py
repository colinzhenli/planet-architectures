"""Step 4: the data dictionary, what every column of planets_clean.csv means.

Run from the code folder:  python scripts/04_data_dictionary.py

Reads   data/derived/planets_clean.csv, data/raw/<snapshot>/ps_columns.csv
Writes  data/derived/data_dictionary.csv and data_dictionary.md
"""
import pandas as pd

from utils import audit_utils, data_utils


def main():
    config = data_utils.load_config()
    planets = pd.read_csv(data_utils.DERIVED_DIR / "planets_clean.csv", low_memory=False)
    archive_columns = pd.read_csv(data_utils.snapshot_file(config, "ps_columns.csv")).set_index("column_name")

    table = audit_utils.data_dictionary(planets, archive_columns)
    lines = audit_utils.data_dictionary_markdown(table, config["snapshot_dir"], len(planets))

    table.to_csv(data_utils.DERIVED_DIR / "data_dictionary.csv", index=False)
    (data_utils.DERIVED_DIR / "data_dictionary.md").write_text("\n".join(lines), encoding="utf-8")
    print("Documented %d columns" % len(table))
    print(table.groupby("group").size().to_string())


if __name__ == "__main__":
    main()
