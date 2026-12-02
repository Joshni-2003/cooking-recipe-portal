
import './IngredientEditor.css';

function IngredientEditor({ ingredients, setIngredients }) {
    function handleIngredientChange(index, field, value) {
        const updatedIngredients = [...ingredients];

        updatedIngredients[index] = {
            ...updatedIngredients[index],
            [field]: value
        };

        setIngredients(updatedIngredients);
    }

    function addIngredient() {
        setIngredients([
            ...ingredients,
            { name: '', quantity: '', unit: 'cup' }
        ]);
    }

    function deleteIngredient(index) {
        setIngredients(ingredients.filter((_, i) => i !== index));
    }

    return (
        <section className="ingredient-editor">
            <div className="ingredient-editor-heading">
                <div className="ingredient-heading-content">
                    <span className="ingredient-section-label">RECIPE BUILDER</span>
                    <h3>Recipe Ingredients</h3>
                    <p>Add all the ingredients needed to prepare your recipe.</p>
                </div>

                <span className="ingredient-count">
                    {ingredients.length} {ingredients.length === 1 ? 'Ingredient' : 'Ingredients'}
                </span>
            </div>

            <div className="ingredient-list">
                {ingredients.map((ingredient, index) => (
                    <div className="ingredient-row" key={index}>
                        <div className="ingredient-number">
                            {String(index + 1).padStart(2, '0')}
                        </div>

                        <div className="ingredient-field ingredient-name-field">
                            <label htmlFor={`ingredient-name-${index}`}>
                                Ingredient Name
                            </label>
                            <input
                                id={`ingredient-name-${index}`}
                                type="text"
                                placeholder="e.g. All-purpose flour"
                                value={ingredient.name}
                                onChange={e =>
                                    handleIngredientChange(index, 'name', e.target.value)
                                }
                            />
                        </div>

                        <div className="ingredient-field ingredient-quantity-field">
                            <label htmlFor={`ingredient-quantity-${index}`}>
                                Quantity
                            </label>
                            <input
                                id={`ingredient-quantity-${index}`}
                                type="number"
                                placeholder="Amount"
                                min="0.01"
                                step="0.01"
                                value={ingredient.quantity}
                                onChange={e =>
                                    handleIngredientChange(index, 'quantity', e.target.value)
                                }
                            />
                        </div>

                        <div className="ingredient-field ingredient-unit-field">
                            <label htmlFor={`ingredient-unit-${index}`}>
                                Measurement
                            </label>
                            <select
                                id={`ingredient-unit-${index}`}
                                value={ingredient.unit}
                                onChange={e =>
                                    handleIngredientChange(index, 'unit', e.target.value)
                                }
                            >
                                <option value="cup">Cup</option>
                                <option value="tbsp">Tablespoon</option>
                                <option value="tsp">Teaspoon</option>
                                <option value="g">Gram</option>
                                <option value="kg">Kilogram</option>
                                <option value="ml">Millilitre</option>
                                <option value="piece">Piece</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            className="remove-ingredient-btn"
                            onClick={() => deleteIngredient(index)}
                            aria-label={`Remove ingredient ${index + 1}`}
                            title="Remove ingredient"
                        >
                            <span aria-hidden="true">−</span>
                            <span className="remove-ingredient-text">Remove</span>
                        </button>
                    </div>
                ))}
            </div>

            <div className="ingredient-footer">
                <p>Make sure to include the correct quantity for each ingredient.</p>

                <button
                    type="button"
                    className="add-ingredient-btn"
                    onClick={addIngredient}
                >
                    <span aria-hidden="true">+</span>
                    Add Another Ingredient
                </button>
            </div>
        </section>
    );
}

export default IngredientEditor;
