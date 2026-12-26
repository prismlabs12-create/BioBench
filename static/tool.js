const tool = window.BIOBENCH_TOOL;
const fieldsContainer = document.getElementById("tool-fields");
const form = document.getElementById("tool-form");
const resultPanel = document.getElementById("tool-result");
const resultContent = document.getElementById("result-content");
const errorPanel = document.getElementById("tool-error");
const formula = document.getElementById("tool-formula");
const runButton = document.getElementById("run-button");
if (tool.operation === "molarity") {
    const quantities = {
        concentration: {
            label: "Concentration",
            symbol: "C",
            units: [["pM", 1e-12], ["nM", 1e-9], ["µM", 1e-6], ["mM", 1e-3], ["M", 1]]
        },
        amount: {
            label: "Amount of substance",
            symbol: "n",
            units: [["µmol", 1e-6], ["mmol", 1e-3], ["mol", 1]]
        },
        volume: {
            label: "Solution volume",
            symbol: "V",
            units: [["µL", 1e-6], ["mL", 1e-3], ["L", 1]]
        },
        mass: {
            label: "Solute mass",
            symbol: "m",
            units: [["µg", 1e-6], ["mg", 1e-3], ["g", 1], ["kg", 1000]]
        },
        molar_mass: {
            label: "Molar mass",
            symbol: "Mᵣ",
            units: [["g/mol", 1], ["kg/mol", 1000]]
        }
    };

    const names = Object.keys(quantities);

    formula.textContent = "C = n / V     |     n = m / Mᵣ";

    fieldsContainer.innerHTML = `
        <div class="molarity-intro">
            <span class="molarity-kicker">CALCULATION ENGINE / 01</span>
            <h3>Configure your calculation</h3>
            <p>Enter the quantities you know. Leave the others empty.</p>
        </div>

        <div class="molarity-grid" id="molarity-grid"></div>

        <div class="molarity-target">
            <label for="molarity-target">QUANTITY TO CALCULATE</label>
            <select id="molarity-target">
                ${names.map(key => `
                    <option value="${key}">${quantities[key].label}</option>
                `).join("")}
            </select>
            <label for="molarity-output-unit">RESULT UNIT</label>
            <select id="molarity-output-unit"></select>
        </div>

        <div class="molarity-equation">
            <span>GOVERNING RELATIONSHIPS</span>
            <strong>n = m / Mᵣ</strong>
            <strong>C = n / V</strong>
        </div>
    `;

    const grid = document.getElementById("molarity-grid");
    const target = document.getElementById("molarity-target");
    const outputUnit = document.getElementById("molarity-output-unit");

    names.forEach(key => {
        const q = quantities[key];
        const card = document.createElement("div");
        card.className = "molarity-input-card";

        card.innerHTML = `
            <label for="input-${key}">${q.label}</label>
            <div class="molarity-input-row">
                <input
                    id="input-${key}"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="—"
                >
                <select id="unit-${key}" aria-label="${q.label} unit">
                    ${q.units.map(u => `
                        <option value="${u[1]}">${u[0]}</option>
                    `).join("")}
                </select>
            </div>
            <span class="quantity-symbol">${q.symbol}</span>
        `;

        grid.appendChild(card);
    });

    function updateOutputUnits() {
        const units = quantities[target.value].units;

        outputUnit.innerHTML = units.map(u =>
            `<option value="${u[1]}">${u[0]}</option>`
        ).join("");
    }

    target.addEventListener("change", updateOutputUnits);
    updateOutputUnits();

    form.addEventListener("submit", async event => {
        event.preventDefault();

        errorPanel.textContent = "";
        resultPanel.hidden = true;

        const known = {};

        for (const key of names) {
            const input = document.getElementById(`input-${key}`);

            if (input.value.trim() === "") continue;

            const value = Number(input.value);
            const factor = Number(
                document.getElementById(`unit-${key}`).value
            );

            if (!Number.isFinite(value) || value <= 0) {
                errorPanel.textContent =
                    `Enter a positive value for ${quantities[key].label}.`;
                return;
            }

            known[key] = value * factor;
        }

        if (Object.keys(known).length < 2) {
            errorPanel.textContent =
                "Enter at least two independent known quantities.";
            return;
        }

        if (target.value in known) {
            errorPanel.textContent =
                "The quantity being calculated must be left empty.";
            return;
        }

        runButton.disabled = true;
        runButton.textContent = "Calculating...";

        try {
            const response = await fetch("/api/analyze", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    operation: "molarity",
                    known,
                    solve_for: target.value
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Calculation failed.");
            }

            const values = data.result.known_and_derived_values;
            const key = target.value;
            const factor = Number(outputUnit.value);
            const displayValue = data.result.value / factor;
            const unit = quantities[key].units.find(
                u => u[1] === factor
            )[0];

            const fmt = n => Number(n).toPrecision(6)
                .replace(/\.?0+$/, "");

            let steps = [];

            if (key === "concentration") {
                if (!known.amount) {
                    steps.push([
                        "STEP 01 · MOLES",
                        `n = m / Mᵣ = ${fmt(values.mass)} / ${fmt(values.molar_mass)}`,
                        `n = ${fmt(values.amount)} mol`
                    ]);
                }

                steps.push([
                    `STEP ${steps.length + 1} · CONCENTRATION`,
                    `C = n / V = ${fmt(values.amount)} / ${fmt(values.volume)}`,
                    `C = ${fmt(values.concentration)} mol/L`
                ]);
            } else if (key === "amount") {
                const useConcentration =
                    known.concentration !== undefined &&
                    known.volume !== undefined;

                steps.push(useConcentration ? [
                    "STEP 01 · AMOUNT",
                    `n = C × V = ${fmt(values.concentration)} × ${fmt(values.volume)}`,
                    `n = ${fmt(values.amount)} mol`
                ] : [
                    "STEP 01 · AMOUNT",
                    `n = m / Mᵣ = ${fmt(values.mass)} / ${fmt(values.molar_mass)}`,
                    `n = ${fmt(values.amount)} mol`
                ]);
            } else if (key === "volume") {
                steps.push([
                    "STEP 01 · VOLUME",
                    `V = n / C = ${fmt(values.amount)} / ${fmt(values.concentration)}`,
                    `V = ${fmt(values.volume)} L`
                ]);
            } else if (key === "mass") {
                steps.push([
                    "STEP 01 · MASS",
                    `m = n × Mᵣ = ${fmt(values.amount)} × ${fmt(values.molar_mass)}`,
                    `m = ${fmt(values.mass)} g`
                ]);
            } else {
                steps.push([
                    "STEP 01 · MOLAR MASS",
                    `Mᵣ = m / n = ${fmt(values.mass)} / ${fmt(values.amount)}`,
                    `Mᵣ = ${fmt(values.molar_mass)} g/mol`
                ]);
            }

            resultContent.innerHTML = "";

            const resultMarkup = document.createElement("div");
            resultMarkup.className = "molarity-result";

            resultMarkup.innerHTML = `
                <div class="result-overline">CALCULATION COMPLETE</div>
                <div class="result-label">${quantities[key].label}</div>
                <div class="result-number">${fmt(displayValue)}</div>
                <div class="result-unit">${unit}</div>
                <div class="result-divider"></div>
                <div class="working-heading">WORKED SOLUTION</div>
                ${steps.map(step => `
                    <div class="working-step">
                        <span>${step[0]}</span>
                        <p>${step[1]}</p>
                        <strong>${step[2]}</strong>
                    </div>
                `).join("")}
            `;

            resultContent.appendChild(resultMarkup);
            resultPanel.hidden = false;

        } catch (error) {
            errorPanel.textContent = error.message;
        } finally {
            runButton.disabled = false;
            runButton.textContent = "Run calculation →";
        }
    });

    runButton.textContent = "Run calculation →";

} else {
const concentrationUnits = [
    { label: "µM", factor: 0.000001 },
    { label: "mM", factor: 0.001 },
    { label: "M", factor: 1 }
];

const volumeUnits = [
    { label: "mL", factor: 0.001 },
    { label: "L", factor: 1 }
];

const massUnits = [
    { label: "mg", factor: 0.001 },
    { label: "g", factor: 1 }
];

const schemas = {
    dna_analysis: {
        fields: [
            { key: "sequence", label: "DNA sequence", type: "textarea" }
        ],
        formula: "GC% = (G + C) / total nucleotides × 100"
    },

    reverse_complement: {
        fields: [
            { key: "sequence", label: "DNA sequence", type: "textarea" }
        ],
        formula: "A ↔ T and G ↔ C, followed by reversing the sequence."
    },

    transcription: {
        fields: [
            { key: "sequence", label: "DNA sequence", type: "textarea" }
        ],
        formula: "DNA template is transcribed into complementary RNA, using U instead of T."
    },

    protein_translation: {
        fields: [
            { key: "sequence", label: "Coding DNA sequence", type: "textarea" }
        ],
        formula: "Each codon contains three nucleotides and corresponds to an amino acid or stop signal."
    },

    molarity: {
        fields: [
            {
                key: "mass_g",
                label: "Solute mass",
                type: "number",
                units: massUnits
            },
            {
                key: "molecular_weight_g_mol",
                label: "Molecular weight",
                type: "number",
                unit: "g/mol"
            },
            {
                key: "volume_l",
                label: "Solution volume",
                type: "number",
                units: volumeUnits
            }
        ],
        formula: "Molarity = (mass / molecular weight) / volume"
    },

    dilution: {
        fields: [
            {
                key: "stock_m",
                label: "Stock concentration",
                type: "number",
                units: concentrationUnits
            },
            {
                key: "target_m",
                label: "Target concentration",
                type: "number",
                units: concentrationUnits
            },
            {
                key: "final_volume_l",
                label: "Final volume",
                type: "number",
                units: volumeUnits
            }
        ],
        formula: "C₁V₁ = C₂V₂"
    },

    required_mass: {
        fields: [
            {
                key: "target_m",
                label: "Target concentration",
                type: "number",
                units: concentrationUnits
            },
            {
                key: "molecular_weight_g_mol",
                label: "Molecular weight",
                type: "number",
                unit: "g/mol"
            },
            {
                key: "volume_l",
                label: "Solution volume",
                type: "number",
                units: volumeUnits
            }
        ],
        formula: "Mass = concentration × molecular weight × volume"
    }
};

const schema = schemas[tool.operation];

if (!schema) {
    errorPanel.textContent = "This tool is not configured.";
    runButton.disabled = true;
} else {
    formula.textContent = schema.formula;
    renderFields();
}

function renderFields() {
    fieldsContainer.replaceChildren();

    schema.fields.forEach(field => {
        const wrapper = document.createElement("div");
        wrapper.className = "field";

        const label = document.createElement("label");
        label.textContent = field.label;
        label.htmlFor = field.key;

        let input;

        if (field.type === "textarea") {
            input = document.createElement("textarea");
            input.rows = 5;
            input.placeholder = "Enter your sequence...";
        } else {
            const row = document.createElement("div");
            row.className = "unit-input-row";

            input = document.createElement("input");
            input.type = "number";
            input.step = "any";
            input.min = "0";
            input.placeholder = "Enter a value";

            row.appendChild(input);

            if (field.units) {
                const select = document.createElement("select");
                select.setAttribute("aria-label", field.label + " unit");

                field.units.forEach(unit => {
                    const option = document.createElement("option");
                    option.value = unit.factor;
                    option.textContent = unit.label;
                    select.appendChild(option);
                });

                row.appendChild(select);
                wrapper.appendChild(label);
                wrapper.appendChild(row);

                input.id = field.key;
                input.dataset.key = field.key;
                input.dataset.unitSelector = field.key;
                select.dataset.unitFor = field.key;

                fieldsContainer.appendChild(wrapper);
                return;
            }

            if (field.unit) {
                const unitLabel = document.createElement("span");
                unitLabel.className = "fixed-unit";
                unitLabel.textContent = field.unit;
                row.appendChild(unitLabel);
            }

            input.id = field.key;
            wrapper.appendChild(label);
            wrapper.appendChild(row);
            fieldsContainer.appendChild(wrapper);
            return;
        }

        input.id = field.key;
        wrapper.appendChild(label);
        wrapper.appendChild(input);
        fieldsContainer.appendChild(wrapper);
    });
}

function collectPayload() {
    const payload = {
        operation: tool.operation
    };

    for (const field of schema.fields) {
        const input = document.getElementById(field.key);

        if (field.type === "textarea") {
            payload[field.key] = input.value.trim();
            continue;
        }

        const value = Number(input.value);

        if (input.value.trim() === "" || !Number.isFinite(value)) {
            throw new Error("Enter a valid value for " + field.label + ".");
        }

        if (value <= 0) {
            throw new Error(field.label + " must be greater than zero.");
        }

        let factor = 1;

        if (field.units) {
            const selector = document.querySelector(
                `[data-unit-for="${field.key}"]`
            );
            factor = Number(selector.value);
        }

        payload[field.key] = value * factor;
    }

    return payload;
}

form.addEventListener("submit", async event => {
    event.preventDefault();

    errorPanel.textContent = "";
    resultPanel.hidden = true;
    runButton.disabled = true;
    runButton.textContent = "Analysing...";

    try {
        const payload = collectPayload();

        const response = await fetch("/api/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Analysis failed.");
        }

        resultContent.textContent = JSON.stringify(
            data.result,
            null,
            2
        );

        resultPanel.hidden = false;

    } catch (error) {
        errorPanel.textContent = error.message;
    } finally {
        runButton.disabled = false;
        runButton.textContent = "Run analysis →";
    }
});
}
