# Airflow Schedule Check

An offline review tool for mechanical BIM teams and students working with exported Revit equipment schedules. Find repeated tags and questionable airflow entries before reviewing the model. No installation, server, or Revit plug-in required.

## Try it

1. Choose **Code → Download ZIP** on GitHub. Extract the whole folder and open **index.html** in a modern browser. Keep both JavaScript files beside it.
2. Select **Try sample data**. The synthetic schedule has seven equipment rows. Expect six findings across five rows. Both FCU-02 entries are flagged, and one also has zero airflow.
3. Choose **Download findings** to save a CSV with the original line numbers. Correct the model and export again to check changes.

## Check your own export

Export an itemized equipment schedule with a header row, a tag column such as Mark, and a design airflow column. Omit totals, group headings and extra header rows. Choose the CSV, TSV or TXT file, verify the two column selections, and click **Check schedule**. Only the first 500 findings are displayed. The report includes all findings.

| Check | Rule |
| --- | --- |
| Missing tag | Empty after trimming surrounding whitespace |
| Duplicate tag | Same tag ignoring case and surrounding whitespace, across the whole file |
| Missing airflow | No value in the selected cell |
| Non-positive airflow | Zero or negative numeric value |
| Check airflow format | Cannot interpret the value using the supported formats |
| Column count mismatch | Row width differs from the header. Other checks skip this row. |

The parser detects commas, tabs and semicolons. Use UTF-8 or UTF-16 with a byte order mark. A single-cell title may precede the heading. Quoted fields may contain delimiters, doubled quotes and line breaks. Source lines start at 1.

Use a decimal point and no thousands separators. Supported suffixes are CFM, L/s, m³/h, m3/h, m³/s and m3/s. Plain numbers are accepted. The checker does not convert units or assess design capacity. Review zero flows and shared tags against project requirements. A finding is a prompt for review.

## Privacy and contributions

The app reads the selected file in your browser and makes no network requests. The CSV report prefixes potential spreadsheet formulas with an apostrophe. Treat reports as project data. Use synthetic examples in public issues and pull requests.

Run the tests with Node.js 20 or newer from this folder. No package installation is needed.

    node --test checker.test.js

For a parser change, include a small synthetic export, the expected findings and a regression test. To report a problem, include the delimiter, encoding, browser version and steps to reproduce.

Independent project. Not affiliated with Autodesk. Licensed under the [MIT License](LICENSE).
