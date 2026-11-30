
import biryaniImage from '../assets/Biryani.png';
import chickenBiryaniImage from '../assets/ChickenBiryani.jpg';
import muttonBiryaniImage from '../assets/MuttonBiryani.jpg';
import eggBiryaniImage from '../assets/EggBiryani.jpg';
import paneerBiryaniImage from '../assets/PaneerBiryani.jpg';
import prawnBiryaniImage from '../assets/PrawnBiryani.png';
import chicken65Image from '../assets/Chicken65.jpg';
import chickenTikkaImage from '../assets/ChickenTikka.jpg';
import chilliChickenImage from '../assets/ChilliChicken.jpg';
import paneerTikkaImage from '../assets/PaneerTikka.jpg';
import vegManchurianImage from '../assets/VegManchurian.jpg';
import gobiManchurianImage from '../assets/GobiManchurian.jpg';
import butterChickenImage from '../assets/ButterChicken.jpg';
import paneerButterMasalaImage from '../assets/PaneerButterMasala.jpg';
import chickenCurryImage from '../assets/ChickenCurry.jpg';
import muttonCurryImage from '../assets/MuttonCurry.jpg';
import dalTadkaImage from '../assets/DalTadka.jpg';
import choleBhatureImage from '../assets/CholeBhature.jpg';
import masalaDosaImage from '../assets/MasalaDosa.jpg';
import idliSambarImage from '../assets/IdliSambar.jpg';
import pesarattuImage from '../assets/Pesarattu.jpg';
import pooriMasalaImage from '../assets/PooriMasala.jpg';
import friedRiceImage from '../assets/FriedRice.jpg';
import chickenFriedRiceImage from '../assets/ChickenFriedRice.jpg';
import hakkaNoodlesImage from '../assets/HakkaNoodles.jpg';
import margheritaPizzaImage from '../assets/MargheritaPizza.jpg';
import whiteSaucePastaImage from '../assets/WhiteSaucePasta.jpg';
import chocolateCakeImage from '../assets/ChocolateCake.jpg';
import gulabJamunImage from '../assets/GulabJamun.jpg';
import rasmalaiImage from '../assets/Rasmalai.jpg';

export const recipes = [
    {
        id: 1,
        name: "Vegetable Biryani",
        category: "Biryani",
        time: 40,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indian",
        description: "Aromatic basmati rice cooked with fresh vegetables and traditional biryani spices.",
        image: biryaniImage,
        servings: 2,
        ingredients: [
            { name: "Basmati Rice", quantity: 1, unit: "cup" },
            { name: "Mixed Vegetables", quantity: 1, unit: "cup" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Tomato", quantity: 1, unit: "medium" },
            { name: "Biryani Masala", quantity: 1, unit: "tsp" },
            { name: "Oil", quantity: 2, unit: "tbsp" }
        ],
        instructions: [
            "Wash and soak basmati rice for 20 minutes.",
            "Heat oil and fry sliced onions until golden.",
            "Add tomatoes, vegetables and biryani masala.",
            "Add rice and required water.",
            "Cook until the rice is soft and fluffy.",
            "Serve hot with raita."
        ]
    },
    {
        id: 2,
        name: "Chicken Biryani",
        category: "Biryani",
        time: 55,
        preparationTime: 20,
        difficulty: "Medium",
        cuisine: "Indian",
        description: "Hotel-style chicken biryani prepared with marinated chicken, basmati rice and aromatic spices.",
        image: chickenBiryaniImage,
        servings: 2,
        ingredients: [
            { name: "Chicken", quantity: 300, unit: "g" },
            { name: "Basmati Rice", quantity: 1, unit: "cup" },
            { name: "Onion", quantity: 2, unit: "medium" },
            { name: "Curd", quantity: 0.5, unit: "cup" },
            { name: "Biryani Masala", quantity: 1, unit: "tbsp" },
            { name: "Ginger Garlic Paste", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Marinate chicken with curd, spices and ginger garlic paste.",
            "Soak rice and cook until partially done.",
            "Fry onions until golden brown.",
            "Cook marinated chicken until almost tender.",
            "Layer rice over the chicken and cook on low heat.",
            "Garnish with coriander and serve hot."
        ]
    },
    {
        id: 3,
        name: "Mutton Biryani",
        category: "Biryani",
        time: 90,
        preparationTime: 25,
        difficulty: "Hard",
        cuisine: "Indian",
        description: "Traditional dum-style mutton biryani with tender meat, fragrant rice and rich spices.",
        image: muttonBiryaniImage,
        servings: 3,
        ingredients: [
            { name: "Mutton", quantity: 400, unit: "g" },
            { name: "Basmati Rice", quantity: 1.5, unit: "cups" },
            { name: "Onion", quantity: 2, unit: "medium" },
            { name: "Curd", quantity: 0.5, unit: "cup" },
            { name: "Biryani Masala", quantity: 1, unit: "tbsp" },
            { name: "Mint Leaves", quantity: 0.5, unit: "cup" }
        ],
        instructions: [
            "Marinate mutton with curd and biryani spices.",
            "Cook mutton until tender.",
            "Boil rice until it is partially cooked.",
            "Fry onions and prepare the masala.",
            "Layer rice and mutton in a heavy pot.",
            "Cook on low heat until fully done."
        ]
    },
    {
        id: 4,
        name: "Egg Biryani",
        category: "Biryani",
        time: 40,
        preparationTime: 15,
        difficulty: "Easy",
        cuisine: "Indian",
        description: "Flavourful biryani made with boiled eggs, basmati rice and spicy onion masala.",
        image: eggBiryaniImage,
        servings: 2,
        ingredients: [
            { name: "Eggs", quantity: 3, unit: "pieces" },
            { name: "Basmati Rice", quantity: 1, unit: "cup" },
            { name: "Onion", quantity: 1, unit: "large" },
            { name: "Tomato", quantity: 1, unit: "medium" },
            { name: "Biryani Masala", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Boil eggs and make small cuts in them.",
            "Cook basmati rice until partially done.",
            "Fry onions and add tomatoes and spices.",
            "Add boiled eggs and mix gently.",
            "Layer rice over the egg masala.",
            "Cook on low heat and serve."
        ]
    },
    {
        id: 5,
        name: "Paneer Biryani",
        category: "Biryani",
        time: 40,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indian",
        description: "A delicious vegetarian biryani prepared with soft paneer cubes and fragrant spices.",
        image: paneerBiryaniImage,
        servings: 2,
        ingredients: [
            { name: "Paneer", quantity: 200, unit: "g" },
            { name: "Basmati Rice", quantity: 1, unit: "cup" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Curd", quantity: 0.5, unit: "cup" },
            { name: "Biryani Masala", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Cut paneer into cubes.",
            "Marinate paneer with curd and spices.",
            "Cook rice until partially done.",
            "Prepare masala with onions and tomatoes.",
            "Add paneer and layer with rice.",
            "Cook on low heat and serve."
        ]
    },
    {
        id: 6,
        name: "Prawn Biryani",
        category: "Biryani",
        time: 40,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indian",
        description: "Coastal-style biryani with juicy prawns, basmati rice and aromatic masala.",
        image: prawnBiryaniImage,
        servings: 2,
        ingredients: [
            { name: "Prawns", quantity: 250, unit: "g" },
            { name: "Basmati Rice", quantity: 1, unit: "cup" },
            { name: "Onion", quantity: 1, unit: "large" },
            { name: "Tomato", quantity: 1, unit: "medium" },
            { name: "Ginger Garlic Paste", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Clean and marinate the prawns.",
            "Wash and soak the rice.",
            "Fry onions and add tomatoes and spices.",
            "Add prawns and cook until almost done.",
            "Add partially cooked rice.",
            "Cover and cook until the rice is ready."
        ]
    },
    {
        id: 7,
        name: "Chicken 65",
        category: "Starters",
        time: 30,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "South Indian",
        description: "Crispy and spicy deep-fried chicken pieces tossed with curry leaves and green chillies.",
        image: chicken65Image,
        servings: 2,
        ingredients: [
            { name: "Boneless Chicken", quantity: 300, unit: "g" },
            { name: "Corn Flour", quantity: 2, unit: "tbsp" },
            { name: "Curd", quantity: 2, unit: "tbsp" },
            { name: "Chilli Powder", quantity: 1, unit: "tsp" },
            { name: "Ginger Garlic Paste", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Cut chicken into small pieces.",
            "Mix chicken with curd and spices.",
            "Add corn flour and coat evenly.",
            "Deep fry until crispy and fully cooked.",
            "Toss with curry leaves and green chillies.",
            "Serve hot with lemon."
        ]
    },
    {
        id: 8,
        name: "Chicken Tikka",
        category: "Starters",
        time: 35,
        preparationTime: 20,
        difficulty: "Medium",
        cuisine: "North Indian",
        description: "Juicy chicken pieces marinated in yoghurt and spices, grilled until smoky and tender.",
        image: chickenTikkaImage,
        servings: 2,
        ingredients: [
            { name: "Chicken", quantity: 300, unit: "g" },
            { name: "Curd", quantity: 0.5, unit: "cup" },
            { name: "Red Chilli Powder", quantity: 1, unit: "tsp" },
            { name: "Garam Masala", quantity: 1, unit: "tsp" },
            { name: "Lemon Juice", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Cut chicken into medium-sized pieces.",
            "Mix curd, spices and lemon juice.",
            "Marinate chicken for at least 30 minutes.",
            "Place chicken pieces on skewers.",
            "Grill until cooked and slightly charred.",
            "Serve with mint chutney."
        ]
    },
    {
        id: 9,
        name: "Chilli Chicken",
        category: "Starters",
        time: 35,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indo-Chinese",
        description: "Popular restaurant-style chilli chicken tossed with capsicum, onions and spicy sauces.",
        image: chilliChickenImage,
        servings: 2,
        ingredients: [
            { name: "Boneless Chicken", quantity: 250, unit: "g" },
            { name: "Capsicum", quantity: 1, unit: "piece" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Soy Sauce", quantity: 1, unit: "tbsp" },
            { name: "Chilli Sauce", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Cut chicken into bite-sized pieces.",
            "Coat chicken with corn flour and spices.",
            "Fry until golden and fully cooked.",
            "Stir-fry onion and capsicum.",
            "Add soy sauce and chilli sauce.",
            "Toss chicken in the sauce and serve."
        ]
    },
    {
        id: 10,
        name: "Paneer Tikka",
        category: "Starters",
        time: 30,
        preparationTime: 15,
        difficulty: "Easy",
        cuisine: "North Indian",
        description: "Grilled paneer cubes marinated in spiced yoghurt with capsicum and onions.",
        image: paneerTikkaImage,
        servings: 2,
        ingredients: [
            { name: "Paneer", quantity: 200, unit: "g" },
            { name: "Curd", quantity: 0.5, unit: "cup" },
            { name: "Capsicum", quantity: 1, unit: "piece" },
            { name: "Onion", quantity: 1, unit: "piece" },
            { name: "Tikka Masala", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Cut paneer and vegetables into cubes.",
            "Mix curd with tikka masala.",
            "Coat paneer and vegetables with the mixture.",
            "Arrange on skewers.",
            "Grill until lightly charred.",
            "Serve with mint chutney."
        ]
    },
    {
        id: 11,
        name: "Veg Manchurian",
        category: "Starters",
        time: 35,
        preparationTime: 20,
        difficulty: "Medium",
        cuisine: "Indo-Chinese",
        description: "Crispy vegetable balls tossed in a delicious Indo-Chinese garlic and soy sauce.",
        image: vegManchurianImage,
        servings: 2,
        ingredients: [
            { name: "Cabbage", quantity: 1, unit: "cup" },
            { name: "Carrot", quantity: 1, unit: "piece" },
            { name: "Corn Flour", quantity: 3, unit: "tbsp" },
            { name: "Soy Sauce", quantity: 1, unit: "tbsp" },
            { name: "Garlic", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Grate cabbage and carrot.",
            "Mix vegetables with corn flour and spices.",
            "Shape into small balls and fry.",
            "Prepare sauce with garlic and soy sauce.",
            "Add the fried balls to the sauce.",
            "Toss well and serve hot."
        ]
    },
    {
        id: 12,
        name: "Gobi Manchurian",
        category: "Starters",
        time: 35,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indo-Chinese",
        description: "Crispy cauliflower florets coated in a spicy, tangy restaurant-style Manchurian sauce.",
        image: gobiManchurianImage,
        servings: 2,
        ingredients: [
            { name: "Cauliflower", quantity: 1, unit: "small" },
            { name: "Corn Flour", quantity: 3, unit: "tbsp" },
            { name: "All-purpose Flour", quantity: 2, unit: "tbsp" },
            { name: "Soy Sauce", quantity: 1, unit: "tbsp" },
            { name: "Garlic", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Cut cauliflower into florets and wash.",
            "Boil briefly and drain.",
            "Coat with flour, corn flour and spices.",
            "Fry until golden and crispy.",
            "Prepare sauce with garlic and soy sauce.",
            "Toss cauliflower in sauce and serve."
        ]
    },
    {
        id: 13,
        name: "Butter Chicken",
        category: "Main Course",
        time: 45,
        preparationTime: 20,
        difficulty: "Medium",
        cuisine: "North Indian",
        description: "Creamy tomato-based curry with tender chicken, butter and fragrant Indian spices.",
        image: butterChickenImage,
        servings: 3,
        ingredients: [
            { name: "Chicken", quantity: 300, unit: "g" },
            { name: "Tomatoes", quantity: 3, unit: "medium" },
            { name: "Butter", quantity: 2, unit: "tbsp" },
            { name: "Cream", quantity: 3, unit: "tbsp" },
            { name: "Garam Masala", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Marinate chicken with curd and spices.",
            "Cook chicken until lightly browned.",
            "Prepare tomato gravy with butter.",
            "Blend the gravy until smooth.",
            "Add chicken and simmer.",
            "Finish with cream and serve."
        ]
    },
    {
        id: 14,
        name: "Paneer Butter Masala",
        category: "Main Course",
        time: 35,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "North Indian",
        description: "Soft paneer cubes cooked in a rich and creamy tomato-butter gravy.",
        image: paneerButterMasalaImage,
        servings: 2,
        ingredients: [
            { name: "Paneer", quantity: 200, unit: "g" },
            { name: "Tomatoes", quantity: 2, unit: "medium" },
            { name: "Butter", quantity: 2, unit: "tbsp" },
            { name: "Cream", quantity: 2, unit: "tbsp" },
            { name: "Garam Masala", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Cut paneer into cubes.",
            "Cook tomatoes with spices and blend.",
            "Heat butter in a pan.",
            "Add the tomato gravy and simmer.",
            "Add paneer and cream.",
            "Serve hot with naan or rice."
        ]
    },
    {
        id: 15,
        name: "Chicken Curry",
        category: "Main Course",
        time: 45,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indian",
        description: "Traditional Indian chicken curry cooked with onions, tomatoes and aromatic spices.",
        image: chickenCurryImage,
        servings: 3,
        ingredients: [
            { name: "Chicken", quantity: 400, unit: "g" },
            { name: "Onion", quantity: 2, unit: "medium" },
            { name: "Tomato", quantity: 2, unit: "medium" },
            { name: "Ginger Garlic Paste", quantity: 1, unit: "tbsp" },
            { name: "Curry Powder", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Heat oil and fry chopped onions.",
            "Add ginger garlic paste.",
            "Add tomatoes and spices.",
            "Add chicken and mix well.",
            "Pour water and cook until chicken is tender.",
            "Garnish with coriander and serve."
        ]
    },
    {
        id: 16,
        name: "Mutton Curry",
        category: "Main Course",
        time: 75,
        preparationTime: 20,
        difficulty: "Hard",
        cuisine: "Indian",
        description: "A hearty mutton curry with tender meat simmered in a rich onion and tomato gravy.",
        image: muttonCurryImage,
        servings: 3,
        ingredients: [
            { name: "Mutton", quantity: 400, unit: "g" },
            { name: "Onion", quantity: 2, unit: "medium" },
            { name: "Tomato", quantity: 2, unit: "medium" },
            { name: "Ginger Garlic Paste", quantity: 1, unit: "tbsp" },
            { name: "Garam Masala", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Wash and prepare the mutton.",
            "Fry onions until golden.",
            "Add ginger garlic paste and tomatoes.",
            "Add mutton and all the spices.",
            "Add water and pressure cook until tender.",
            "Garnish with coriander and serve."
        ]
    },
    {
        id: 17,
        name: "Dal Tadka",
        category: "Main Course",
        time: 30,
        preparationTime: 10,
        difficulty: "Easy",
        cuisine: "North Indian",
        description: "Comforting yellow lentils finished with a sizzling tempering of garlic, cumin and chillies.",
        image: dalTadkaImage,
        servings: 2,
        ingredients: [
            { name: "Toor Dal", quantity: 1, unit: "cup" },
            { name: "Tomato", quantity: 1, unit: "medium" },
            { name: "Garlic", quantity: 4, unit: "cloves" },
            { name: "Cumin Seeds", quantity: 1, unit: "tsp" },
            { name: "Ghee", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Wash and pressure cook the dal.",
            "Mash the cooked dal lightly.",
            "Add tomatoes and spices.",
            "Heat ghee in a small pan.",
            "Add cumin and garlic for tempering.",
            "Pour over dal and serve."
        ]
    },
    {
        id: 18,
        name: "Chole Bhature",
        category: "Main Course",
        time: 50,
        preparationTime: 20,
        difficulty: "Medium",
        cuisine: "North Indian",
        description: "A famous North Indian combination of spicy chickpea curry and fluffy deep-fried bread.",
        image: choleBhatureImage,
        servings: 2,
        ingredients: [
            { name: "Chickpeas", quantity: 1, unit: "cup" },
            { name: "All-purpose Flour", quantity: 2, unit: "cups" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Tomato", quantity: 2, unit: "medium" },
            { name: "Chole Masala", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Soak chickpeas overnight and cook until soft.",
            "Prepare gravy with onions and tomatoes.",
            "Add chickpeas and chole masala.",
            "Knead flour into a soft bhature dough.",
            "Roll and deep fry the bhature.",
            "Serve hot together."
        ]
    },
    {
        id: 19,
        name: "Masala Dosa",
        category: "South Indian",
        time: 30,
        preparationTime: 15,
        difficulty: "Easy",
        cuisine: "South Indian",
        description: "Crispy golden dosa filled with spiced potato masala, served with chutney and sambar.",
        image: masalaDosaImage,
        servings: 2,
        ingredients: [
            { name: "Dosa Batter", quantity: 2, unit: "cups" },
            { name: "Potatoes", quantity: 2, unit: "medium" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Mustard Seeds", quantity: 0.5, unit: "tsp" },
            { name: "Oil", quantity: 2, unit: "tbsp" }
        ],
        instructions: [
            "Boil and mash the potatoes.",
            "Prepare potato masala with onions and spices.",
            "Heat a dosa pan.",
            "Spread batter into a thin circle.",
            "Add potato masala and fold.",
            "Serve with chutney and sambar."
        ]
    },
    {
        id: 20,
        name: "Idli Sambar",
        category: "South Indian",
        time: 25,
        preparationTime: 10,
        difficulty: "Easy",
        cuisine: "South Indian",
        description: "Soft steamed idlis served with traditional vegetable sambar and coconut chutney.",
        image: idliSambarImage,
        servings: 2,
        ingredients: [
            { name: "Idli Batter", quantity: 2, unit: "cups" },
            { name: "Toor Dal", quantity: 0.5, unit: "cup" },
            { name: "Mixed Vegetables", quantity: 1, unit: "cup" },
            { name: "Sambar Powder", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Pour batter into greased idli moulds.",
            "Steam until idlis are cooked.",
            "Cook toor dal until soft.",
            "Add vegetables and sambar powder.",
            "Simmer until vegetables are tender.",
            "Serve hot idlis with sambar."
        ]
    },
    {
        id: 21,
        name: "Pesarattu",
        category: "South Indian",
        time: 25,
        preparationTime: 15,
        difficulty: "Easy",
        cuisine: "South Indian",
        description: "Andhra-style green gram dosa served with ginger chutney and chopped onions.",
        image: pesarattuImage,
        servings: 2,
        ingredients: [
            { name: "Green Gram", quantity: 1, unit: "cup" },
            { name: "Green Chillies", quantity: 2, unit: "pieces" },
            { name: "Ginger", quantity: 1, unit: "inch" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Cumin Seeds", quantity: 0.5, unit: "tsp" }
        ],
        instructions: [
            "Soak green gram for several hours.",
            "Grind with ginger and green chillies.",
            "Add cumin seeds and salt.",
            "Spread batter on a hot pan.",
            "Sprinkle chopped onions.",
            "Cook both sides and serve."
        ]
    },
    {
        id: 22,
        name: "Poori Masala",
        category: "South Indian",
        time: 30,
        preparationTime: 15,
        difficulty: "Easy",
        cuisine: "South Indian",
        description: "Golden puffed pooris served with a mildly spiced potato masala.",
        image: pooriMasalaImage,
        servings: 2,
        ingredients: [
            { name: "Wheat Flour", quantity: 2, unit: "cups" },
            { name: "Potatoes", quantity: 2, unit: "medium" },
            { name: "Onion", quantity: 1, unit: "medium" },
            { name: "Mustard Seeds", quantity: 0.5, unit: "tsp" },
            { name: "Oil", quantity: 2, unit: "tbsp" }
        ],
        instructions: [
            "Knead wheat flour into a firm dough.",
            "Boil and mash the potatoes.",
            "Prepare potato masala with onions and spices.",
            "Roll small dough portions into circles.",
            "Deep fry until pooris puff up.",
            "Serve hot with potato masala."
        ]
    },
    {
        id: 23,
        name: "Veg Fried Rice",
        category: "Chinese",
        time: 25,
        preparationTime: 10,
        difficulty: "Easy",
        cuisine: "Indo-Chinese",
        description: "Restaurant-style fried rice tossed with colourful vegetables, garlic and soy sauce.",
        image: friedRiceImage,
        servings: 2,
        ingredients: [
            { name: "Cooked Rice", quantity: 2, unit: "cups" },
            { name: "Carrot", quantity: 1, unit: "piece" },
            { name: "Beans", quantity: 0.5, unit: "cup" },
            { name: "Capsicum", quantity: 1, unit: "piece" },
            { name: "Soy Sauce", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Cook rice and allow it to cool.",
            "Chop all vegetables finely.",
            "Heat oil and fry garlic.",
            "Add vegetables and stir-fry.",
            "Add rice and soy sauce.",
            "Toss well and serve hot."
        ]
    },
    {
        id: 24,
        name: "Chicken Fried Rice",
        category: "Chinese",
        time: 30,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indo-Chinese",
        description: "Popular Indo-Chinese fried rice with chicken pieces, vegetables and savoury sauces.",
        image: chickenFriedRiceImage,
        servings: 2,
        ingredients: [
            { name: "Cooked Rice", quantity: 2, unit: "cups" },
            { name: "Chicken", quantity: 150, unit: "g" },
            { name: "Carrot", quantity: 1, unit: "piece" },
            { name: "Egg", quantity: 1, unit: "piece" },
            { name: "Soy Sauce", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Cook rice and keep it aside.",
            "Cook chicken pieces until fully done.",
            "Scramble the egg in a hot pan.",
            "Add chopped vegetables and stir-fry.",
            "Add chicken, rice and soy sauce.",
            "Mix well and serve hot."
        ]
    },
    {
        id: 25,
        name: "Hakka Noodles",
        category: "Chinese",
        time: 25,
        preparationTime: 10,
        difficulty: "Easy",
        cuisine: "Indo-Chinese",
        description: "Street-style Hakka noodles tossed with crunchy vegetables and spicy sauces.",
        image: hakkaNoodlesImage,
        servings: 2,
        ingredients: [
            { name: "Noodles", quantity: 200, unit: "g" },
            { name: "Carrot", quantity: 1, unit: "piece" },
            { name: "Cabbage", quantity: 1, unit: "cup" },
            { name: "Capsicum", quantity: 1, unit: "piece" },
            { name: "Soy Sauce", quantity: 1, unit: "tbsp" }
        ],
        instructions: [
            "Boil noodles according to the packet instructions.",
            "Drain and toss with a little oil.",
            "Heat oil and fry chopped garlic.",
            "Add vegetables and stir-fry.",
            "Add noodles and sauces.",
            "Toss well and serve hot."
        ]
    },
    {
        id: 26,
        name: "Margherita Pizza",
        category: "Italian",
        time: 30,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Italian",
        description: "Classic Italian pizza topped with tomato sauce, mozzarella cheese and fresh basil.",
        image: margheritaPizzaImage,
        servings: 2,
        ingredients: [
            { name: "Pizza Base", quantity: 1, unit: "piece" },
            { name: "Tomato Sauce", quantity: 3, unit: "tbsp" },
            { name: "Mozzarella Cheese", quantity: 100, unit: "g" },
            { name: "Basil Leaves", quantity: 5, unit: "leaves" },
            { name: "Olive Oil", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Preheat the oven to 200°C.",
            "Spread tomato sauce over the pizza base.",
            "Add mozzarella cheese.",
            "Arrange basil leaves on top.",
            "Bake until the crust is golden and cheese melts.",
            "Slice and serve hot."
        ]
    },
    {
        id: 27,
        name: "White Sauce Pasta",
        category: "Italian",
        time: 30,
        preparationTime: 10,
        difficulty: "Medium",
        cuisine: "Italian",
        description: "Creamy pasta prepared with white sauce, milk, butter, cheese and mixed vegetables.",
        image: whiteSaucePastaImage,
        servings: 2,
        ingredients: [
            { name: "Pasta", quantity: 200, unit: "g" },
            { name: "Milk", quantity: 1, unit: "cup" },
            { name: "Butter", quantity: 2, unit: "tbsp" },
            { name: "All-purpose Flour", quantity: 1, unit: "tbsp" },
            { name: "Cheese", quantity: 0.5, unit: "cup" }
        ],
        instructions: [
            "Boil pasta until cooked and drain.",
            "Melt butter in a pan.",
            "Add flour and stir gently.",
            "Slowly add milk and mix until creamy.",
            "Add cheese and cooked pasta.",
            "Mix well and serve warm."
        ]
    },
    {
        id: 28,
        name: "Chocolate Cake",
        category: "Dessert",
        time: 50,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "International",
        description: "Soft and moist chocolate cake made with cocoa, flour, sugar and milk.",
        image: chocolateCakeImage,
        servings: 4,
        ingredients: [
            { name: "All-purpose Flour", quantity: 1, unit: "cup" },
            { name: "Sugar", quantity: 1, unit: "cup" },
            { name: "Cocoa Powder", quantity: 0.5, unit: "cup" },
            { name: "Milk", quantity: 1, unit: "cup" },
            { name: "Baking Powder", quantity: 1, unit: "tsp" }
        ],
        instructions: [
            "Preheat the oven to 180°C.",
            "Mix flour, sugar, cocoa and baking powder.",
            "Add milk and mix until smooth.",
            "Pour into a greased cake tin.",
            "Bake until a toothpick comes out clean.",
            "Cool before slicing and serving."
        ]
    },
    {
        id: 29,
        name: "Gulab Jamun",
        category: "Dessert",
        time: 35,
        preparationTime: 15,
        difficulty: "Medium",
        cuisine: "Indian",
        description: "Soft milk-solid dumplings soaked in warm cardamom and sugar syrup.",
        image: gulabJamunImage,
        servings: 4,
        ingredients: [
            { name: "Milk Powder", quantity: 1, unit: "cup" },
            { name: "All-purpose Flour", quantity: 0.25, unit: "cup" },
            { name: "Milk", quantity: 0.25, unit: "cup" },
            { name: "Sugar", quantity: 1, unit: "cup" },
            { name: "Cardamom", quantity: 2, unit: "pieces" }
        ],
        instructions: [
            "Mix milk powder and flour.",
            "Add milk and knead into a soft dough.",
            "Shape into small smooth balls.",
            "Prepare sugar syrup with cardamom.",
            "Fry the balls on low heat until golden.",
            "Soak in warm syrup before serving."
        ]
    },
    {
        id: 30,
        name: "Rasmalai",
        category: "Dessert",
        time: 45,
        preparationTime: 15,
        difficulty: "Hard",
        cuisine: "Indian",
        description: "Delicate soft cheese dumplings soaked in chilled saffron and cardamom-flavoured milk.",
        image: rasmalaiImage,
        servings: 4,
        ingredients: [
            { name: "Milk", quantity: 1, unit: "litre" },
            { name: "Sugar", quantity: 1, unit: "cup" },
            { name: "Lemon Juice", quantity: 2, unit: "tbsp" },
            { name: "Cardamom Powder", quantity: 0.5, unit: "tsp" },
            { name: "Saffron", quantity: 1, unit: "pinch" }
        ],
        instructions: [
            "Boil milk and curdle it with lemon juice.",
            "Strain and wash the chenna.",
            "Knead until smooth and shape into small discs.",
            "Cook the discs in light sugar syrup.",
            "Prepare thickened milk with sugar and saffron.",
            "Add the discs and chill before serving."
        ]
    }
];
