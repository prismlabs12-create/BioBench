const operationSelect = document.getElementById("operation");
const fieldsContainer = document.getElementById("fields");
const form = document.getElementById("analysis-form");
const resultPanel = document.getElementById("result-panel");
const resultContent = document.getElementById("result-content");
const runButton = document.getElementById("run-button");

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

function renderFields() {
    const operation = operationSelect.value;
    fieldsContainer.replaceChildren();

    for (const field of schemas[operation]) {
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

        if (field.type === "number") {
            input.type = "number";
            input.step = "any";
        } else {
            input.placeholder = "Enter sequence using A, T, G and C";
            input.autocapitalize = "characters";
            input.spellcheck = false;
        }

        wrapper.append(label, input);
        fieldsContainer.append(wrapper);
    }

    resultPanel.hidden = true;
}

function showResult(data) {
    resultContent.replaceChildren();

    if (data.success !== true) {
        const error = document.createElement("p");
        error.className = "error";
        error.textContent = data.error || "The operation failed.";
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
                addMetric(grid, key.replaceAll("_", " "), value);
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

function addMetric(container, label, value) {
    const metric = document.createElement("div");
    metric.className = "metric";

    const name = document.createElement("span");
    name.textContent = label;

    const number = document.createElement("strong");
    number.textContent = typeof value === "number"
        ? Number(value.toFixed(6)).toString()
        : String(value);

    metric.append(name, number);
    container.append(metric);
}

operationSelect.addEventListener("change", renderFields);

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        operation: operationSelect.value
    };

    for (const field of schemas[operationSelect.value]) {
        payload[field.name] = form.elements[field.name].value;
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
    } catch {
        showResult({
            success: false,
            error: "Could not reach the BioBench server. Check that it is running."
        });
    } finally {
        runButton.disabled = false;
        runButton.firstElementChild.textContent = "Run analysis";
    }
});

renderFields();
