"use strict";

const toolGrid = document.getElementById("tool-grid");
const searchInput = document.getElementById("tool-search");
const noTools = document.getElementById("no-tools");
const fieldsContainer = document.getElementById("fields");
const form = document.getElementById("analysis-form");
const resultPanel = document.getElementById("result-panel");
const resultContent = document.getElementById("result-content");
const runButton = document.getElementById("run-button");
const activeToolName = document.getElementById("active-tool-name");

const schemas = {
    dna_analysis: [
        { name: "sequence", label: "DNA sequence", type: "textarea" }
    ],
    reverse_complement: [
        { name: "sequence", label: "DNA sequence", type: "textarea" }
    ],
    transcription: [
        { name: "sequence", label: "DNA sequence", type: "textarea" }
    ],
    protein_translation: [
        { name: "sequence", label: "Coding DNA sequence (5′ to 3′)", type: "textarea" }
    ],
    molarity: [
        { name: "mass_g", label: "Solute mass (g)", type: "number" },
        { name: "molecular_weight_g_mol", label: "Molecular weight (g/mol)", type: "number" },
        { name: "volume_l", label: "Solution volume (L)", type: "number" }
    ],
    dilution: [
        { name: "stock_m", label: "Stock concentration (M)", type: "number" },
        { name: "target_m", label: "Target concentration (M)", type: "number" },
        { name: "final_volume_l", label: "Final volume (L)", type: "number" }
    ],
    required_mass: [
        { name: "target_m", label: "Target concentration (M)", type: "number" },
        { name: "molecular_weight_g_mol", label: "Molecular weight (g/mol)", type: "number" },
        { name: "volume_l", label: "Solution volume (L)", type: "number" }
    ]
};

let activeOperation = "dna_analysis";

function selectTool(card) {
    const operation = card.dataset.operation;

    if (!schemas[operation]) {
        console.error("Unknown BioBench operation:", operation);
        return;
    }

    activeOperation = operation;

    document.querySelectorAll(".tool-card").forEach(item => {
        const selected = item === card;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
    });

    const title = card.querySelector("strong");
    activeToolName.textContent = title
        ? title.textContent
        : "Scientific analysis";

    renderFields();
}

function renderFields() {
    fieldsContainer.replaceChildren();

    for (const field of schemas[activeOperation]) {
        const wrapper = document.createElement("div");
        wrapper.className = "field";

        const label = document.createElement("label");
        label.htmlFor = field.name;
        label.textContent = field.label;

        const input = document.createElement(
            field.type === "textarea" ? "textarea" : "input"
        );

        input.id = field.name;
        input.name = field.name;
        input.required = true;
        input.autocomplete = "off";

        if (field.type === "number") {
            input.type = "number";
            input.step = "any";
            input.inputMode = "decimal";
            input.placeholder = "Enter a numerical value";
        } else {
            input.rows = 5;
            input.placeholder = "Enter your sequence using A, T, G and C";
            input.autocapitalize = "characters";
            input.spellcheck = false;
            input.wrap = "soft";
        }

        wrapper.append(label, input);
        fieldsContainer.append(wrapper);
    }

    resultPanel.hidden = true;
}

function addMetric(container, label, value) {
    const metric = document.createElement("div");
    metric.className = "metric";

    const name = document.createElement("span");
    name.textContent = label.replaceAll("_", " ");

    const number = document.createElement("strong");
    number.textContent = typeof value === "number"
        ? Number(value.toFixed(6)).toString()
        : String(value);

    metric.append(name, number);
    container.append(metric);
}

function showResult(data) {
    resultContent.replaceChildren();

    if (!data || data.success !== true) {
        const error = document.createElement("p");
        error.className = "error";
        error.textContent = data?.error || "The analysis could not be completed.";
        resultContent.append(error);
        resultPanel.hidden = false;
        return;
    }

    const result = data.result;

    if (typeof result === "object" && result !== null) {
        const grid = document.createElement("div");
        grid.className = "result-grid";

        for (const [key, value] of Object.entries(result)) {
            if (typeof value === "object" && value !== null) {
                for (const [subKey, subValue] of Object.entries(value)) {
                    addMetric(grid, `${key} · ${subKey}`, subValue);
                }
            } else {
                addMetric(grid, key, value);
            }
        }

        resultContent.append(grid);
    } else {
        const output = document.createElement("div");
        output.className = "result-value";
        output.textContent = String(result);
        resultContent.append(output);
    }

    resultPanel.hidden = false;
}

toolGrid.addEventListener("click", event => {
    const card = event.target.closest(".tool-card");

    if (card && toolGrid.contains(card)) {
        selectTool(card);
    }
});

searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    document.querySelectorAll(".tool-card").forEach(card => {
        const searchableText = (
            card.textContent + " " + (card.dataset.search || "")
        ).toLowerCase();

        const matches = searchableText.includes(query);
        card.hidden = !matches;

        if (matches) visibleCount++;
    });

    noTools.hidden = visibleCount !== 0;
});

form.addEventListener("submit", async event => {
    event.preventDefault();

    const payload = { operation: activeOperation };

    for (const field of schemas[activeOperation]) {
        const input = form.elements.namedItem(field.name);

        if (!input || !input.value.trim()) {
            input?.focus();
            return;
        }

        payload[field.name] = field.type === "number"
            ? Number(input.value)
            : input.value;
    }

    runButton.disabled = true;
    runButton.firstElementChild.textContent = "Processing...";
    resultPanel.hidden = true;

    try {
        const response = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        showResult(data);
    } catch (error) {
        console.error("BioBench request failed:", error);

        showResult({
            success: false,
            error: "Could not reach BioBench. Check that the server is running."
        });
    } finally {
        runButton.disabled = false;
        runButton.firstElementChild.textContent = "Run analysis";
    }
});

const initialCard = toolGrid.querySelector(
    '[data-operation="dna_analysis"]'
);

if (initialCard) {
    selectTool(initialCard);
}
