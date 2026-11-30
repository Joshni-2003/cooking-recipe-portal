
import './InstructionEditor.css';

function InstructionEditor({ instructions, setInstructions }) {
    function handleInstructionChange(index, value) {
        const updatedInstructions = [...instructions];
        updatedInstructions[index] = value;
        setInstructions(updatedInstructions);
    }

    function addInstruction() {
        setInstructions([...instructions, '']);
    }

    function deleteInstruction(index) {
        setInstructions(instructions.filter((_, i) => i !== index));
    }

    return (
        <section className="instruction-editor">
            <div className="instruction-editor-heading">
                <div>
                    <h3>Cooking Instructions</h3>
                    <p>Describe each step clearly to guide others through your recipe.</p>
                </div>

                <span className="instruction-count">
                    {instructions.length} {instructions.length === 1 ? 'step' : 'steps'}
                </span>
            </div>

            <div className="instruction-list">
                {instructions.map((instruction, index) => (
                    <div className="instruction-row" key={index}>
                        <div className="instruction-step-number">
                            <span>{String(index + 1).padStart(2, '0')}</span>
                        </div>

                        <div className="instruction-step-content">
                            <label htmlFor={`instruction-${index}`}>
                                Step {index + 1}
                            </label>

                            <textarea
                                id={`instruction-${index}`}
                                placeholder={`Describe what to do in step ${index + 1}...`}
                                rows={3}
                                value={instruction}
                                onChange={e => handleInstructionChange(index, e.target.value)}
                            />

                            <div className="instruction-row-footer">
                                <span className="instruction-helper-text">
                                    Include cooking times or temperatures when needed.
                                </span>

                                <button
                                    type="button"
                                    className="remove-instruction-btn"
                                    onClick={() => deleteInstruction(index)}
                                    aria-label={`Remove step ${index + 1}`}
                                >
                                    <span aria-hidden="true">×</span>
                                    Remove step
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <button
                type="button"
                className="add-instruction-btn"
                onClick={addInstruction}
            >
                <span aria-hidden="true">+</span>
        Add Another Step
            </button>
        </section>
    );
}

export default InstructionEditor;
