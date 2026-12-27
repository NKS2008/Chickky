
"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { X } from "lucide-react";
import type { Expense } from "@/lib/types";

export default function ReportExport({
  expenses,
}: {
  expenses: Expense[];
}) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");

  const records = useMemo(() => {
    return expenses.filter((e) => {
      return (
        (!from || e.expense_date >= from) &&
        (!to || e.expense_date <= to)
      );
    });
  }, [expenses, from, to]);

  const total = records.reduce(
    (sum, e) => sum + Number(e.amount),
    0
  );

  const rows = records.map((e) => ({
    Date: e.expense_date,
    "Batch / Shed": e.batch_shed || "",
    Category: e.category,
    Description: e.description || "",
    Quantity: e.quantity ?? "",
    Unit: e.unit || "",
    "Amount (INR)": Number(e.amount),
    "Paid To": e.paid_to || "",
    "Payment Method": e.payment_method || "",
  }));

  const fileName = "Chickky_Expense_Report";

  function validateDates() {
    if (from && to && from > to) {
      setError("From date cannot be after To date.");
      return false;
    }

    if (records.length === 0) {
      setError("No expenses found for the selected dates.");
      return false;
    }

    setError("");
    return true;
  }

  // EXCEL DOWNLOAD
  function downloadExcel() {
    if (!validateDates()) return;

    const workbook = XLSX.utils.book_new();

    const summary = [
      ["CHICKKY - FAMILY POULTRY FARM"],
      ["EXPENSE REPORT"],
      [],
      ["From Date", from || "All dates"],
      ["To Date", to || "All dates"],
      ["Total Transactions", records.length],
      ["Total Expenses (INR)", total],
      [],
      ["Generated on", new Date().toLocaleDateString("en-IN")],
    ];

    const summarySheet = XLSX.utils.aoa_to_sheet(summary);

    summarySheet["!cols"] = [
      { wch: 25 },
      { wch: 30 },
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      summarySheet,
      "Summary"
    );

    const expenseSheet = XLSX.utils.json_to_sheet(rows);

    expenseSheet["!cols"] = [
      { wch: 15 },
      { wch: 18 },
      { wch: 25 },
      { wch: 45 },
      { wch: 12 },
      { wch: 12 },
      { wch: 18 },
      { wch: 25 },
      { wch: 20 },
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      expenseSheet,
      "Expense Details"
    );

    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  }

  // CSV DOWNLOAD
  function downloadCSV() {
    if (!validateDates()) return;

    const headers = Object.keys(rows[0]);

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        headers
          .map((header) =>
            escapeCSV(row[header as keyof typeof row])
          )
          .join(",")
      ),
    ].join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${fileName}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  // PDF DOWNLOAD
  function downloadPDF() {
    if (!validateDates()) return;

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFillColor(233, 184, 62);
    doc.rect(0, 0, 297, 35, "F");

    doc.setTextColor(75, 52, 20);
    doc.setFontSize(23);
    doc.setFont("helvetica", "bold");
    doc.text("CHICKKY", 14, 16);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      "FAMILY POULTRY FARM - EXPENSE REPORT",
      14,
      25
    );

    doc.setTextColor(70, 55, 35);
    doc.setFontSize(10);

    doc.text(
      `Period: ${from || "All dates"} to ${to || "All dates"}`,
      14,
      44
    );

    doc.text(
      `Total Transactions: ${records.length}`,
      14,
      52
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);

    doc.text(
      `Total Expenses: Rs. ${total.toLocaleString("en-IN")}`,
      170,
      52
    );

    autoTable(doc, {
      startY: 61,
      head: [[
        "Date",
        "Batch / Shed",
        "Category",
        "Description",
        "Quantity",
        "Unit",
        "Amount (Rs.)",
        "Paid To",
        "Payment Method",
      ]],

      body: records.map((e) => [
        e.expense_date,
        e.batch_shed || "-",
        e.category,
        e.description || "-",
        e.quantity ?? "-",
        e.unit || "-",
        Number(e.amount).toLocaleString("en-IN"),
        e.paid_to || "-",
        e.payment_method || "-",
      ]),

      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak",
      },

      headStyles: {
        fillColor: [233, 184, 62],
        textColor: [65, 48, 25],
        fontStyle: "bold",
      },

      alternateRowStyles: {
        fillColor: [255, 250, 235],
      },

      margin: {
        left: 10,
        right: 10,
      },
    });

    const pageCount = doc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(130, 110, 80);

      doc.text(
        `Chickky Family Poultry Farm | Page ${i} of ${pageCount}`,
        148,
        205,
        { align: "center" }
      );
    }

    doc.save(`${fileName}.pdf`);
  }

  const closePopup = () => {
    setOpen(false);
    setError("");
  };

  return (
    <div style={{ position: "relative" }}>

      {/* DOWNLOAD REPORT BUTTON */}
      <button
        type="button"
        className="subtle-btn"
        onClick={() => setOpen(!open)}
        style={{
          background: "#fff3cd",
          color: "#795719",
          border: "1px solid #eed48a",
          fontWeight: 700,
          padding: "12px 18px",
          borderRadius: "10px",
          cursor: "pointer",
        }}
      >
        ↓ Download Reports
      </button>

      {/* REPORT POPUP */}
      {open && (
        <>
          {/* OUTSIDE CLICK AREA */}
          <div
            onClick={closePopup}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99,
            }}
          />

          <div
            style={{
              position: "absolute",
              right: 0,
              top: "50px",
              zIndex: 100,
              width: "290px",
              maxWidth: "calc(100vw - 30px)",
              background: "#fffdf6",
              border: "1px solid #eee4ca",
              borderRadius: "15px",
              padding: "18px",
              boxShadow: "0 10px 35px #49351f25",
            }}
          >
            {/* TITLE AND CLOSE BUTTON */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                marginBottom: "5px",
              }}
            >
              <h3 style={{
                color: "#59401f",
                margin: 0,
                fontSize: "19px",
              }}>
                🐥 Expense Reports
              </h3>

              <button
                type="button"
                onClick={closePopup}
                title="Close reports"
                aria-label="Close reports"
                style={{
                  border: "none",
                  background: "#fff1d2",
                  color: "#795719",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  minWidth: "32px",
                  fontSize: "20px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{
              fontSize: "12px",
              color: "#8a7659",
              marginTop: "8px",
            }}>
              Download your farm expenses.
            </p>

            {/* FROM DATE */}
            <label style={{
              display: "block",
              marginTop: "15px",
            }}>
              <span style={{ fontSize: "13px" }}>
                From date
              </span>

              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setError("");
                }}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "9px",
                  marginTop: "5px",
                  border: "1px solid #e8dfc8",
                  borderRadius: "8px",
                  boxSizing: "border-box",
                }}
              />
            </label>

            {/* TO DATE */}
            <label style={{
              display: "block",
              marginTop: "12px",
            }}>
              <span style={{ fontSize: "13px" }}>
                To date
              </span>

              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setError("");
                }}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "9px",
                  marginTop: "5px",
                  border: "1px solid #e8dfc8",
                  borderRadius: "8px",
                  boxSizing: "border-box",
                }}
              />
            </label>

            {/* EXPENSE SUMMARY */}
            <div style={{
              background: "#fff5d9",
              padding: "12px",
              borderRadius: "9px",
              marginTop: "15px",
              fontSize: "13px",
              color: "#72501c",
            }}>
              <strong>
                {records.length} transactions
              </strong>

              <div style={{ marginTop: "5px" }}>
                Total: ₹{total.toLocaleString("en-IN")}
              </div>
            </div>

            {error && (
              <p style={{
                color: "#b64c3d",
                fontSize: "12px",
                marginTop: "10px",
              }}>
                {error}
              </p>
            )}

            {/* EXCEL */}
            <button
              type="button"
              onClick={downloadExcel}
              style={downloadButton("#e4f1df", "#416c38")}
            >
              📗 Download Excel (.xlsx)
            </button>

            {/* PDF */}
            <button
              type="button"
              onClick={downloadPDF}
              style={downloadButton("#f9e2dc", "#a64d3d")}
            >
              📕 Download PDF (.pdf)
            </button>

            {/* CSV */}
            <button
              type="button"
              onClick={downloadCSV}
              style={downloadButton("#e2eafa", "#42618f")}
            >
              📘 Download CSV (.csv)
            </button>

            {/* CLEAR DATES */}
            <button
              type="button"
              onClick={() => {
                setFrom("");
                setTo("");
                setError("");
              }}
              style={{
                width: "100%",
                padding: "9px",
                marginTop: "10px",
                background: "transparent",
                border: "1px solid #eee4ca",
                borderRadius: "8px",
                cursor: "pointer",
                color: "#806c4d",
              }}
            >
              Clear dates
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function downloadButton(
  background: string,
  color: string
) {
  return {
    width: "100%",
    padding: "11px",
    marginTop: "10px",
    background,
    color,
    border: "none",
    borderRadius: "9px",
    fontWeight: 700,
    cursor: "pointer",
  } as const;
}
