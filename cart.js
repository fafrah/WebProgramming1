// storing the fragrance products
const products = [
    {
        id: 1,
        name: "Velvet Rose",
        category: "Floral",
        description: "A soft floral fragrance with rose and vanilla notes.",
        price: 49.99,
        image: "https://helloglow.co/wp-content/uploads/2024/05/Fresh-Rose-Petal-Perfume-Oil.jpg"
    },
    {
        id: 2,
        name: "Golden Hour",
        category: "Sweet",
        description: "A warm scent with amber, honey, and vanilla.",
        price: 54.99,
        image: "https://aroma360.com/cdn/shop/files/Gold50mL_1dcd343c-ed01-47f5-b32b-58eaf1820f77.png?v=1767148643&width=1780"
    },
    {
        id: 3,
        name: "Fresh Bloom",
        category: "Fresh",
        description: "A clean fragrance with citrus and light florals.",
        price: 44.99,
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ_bsRE9dsiq_cuiUAe1d6UnzvWlLwZW-kJHgKRaE-g-g&s=10"
    },
    {
        id: 4,
        name: "Midnight Oud",
        category: "Woody",
        description: "A rich fragrance with oud, musk, and sandalwood.",
        price: 64.99,
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTBGzOxEy7JqatdFumx8mhmZZSK9Nr85un6myFsZpi0NA&s=10"
    },
    {
        id: 5,
        name: "Blush Petals",
        category: "Floral",
        description: "A delicate blend of jasmine, rose, and white musk.",
        price: 52.99,
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR010esqZmHVfhjEJNmF2Kmc106ufMDfcV5G99N8Smp1A&s=10"
    },
    {
        id: 6,
        name: "Amber Nights",
        category: "Woody",
        description: "A smooth scent with amber, cedarwood, and spice.",
        price: 59.99,
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnDkd9xViH9G2a7Z9O1AJnWRlRTbZnAzwKsgUk2JwOlA&s=10"
    }
];

// storing the shopping cart
let cart = JSON.parse(localStorage.getItem("rubyCart")) || [];

// gets the product container
const productList = document.getElementById("product-list");

// gets all category buttons
const categoryButtons = document.querySelectorAll(".category-button");

// displays fragrances based on the selected category
function displayProducts(category = "All") {

    // checks if the products page exists
    if (!productList) {
        return;
    }

    // clears the product container
    productList.innerHTML = "";

    // filters products based on the selected category
    const filteredProducts = category === "All"
        ? products
        : products.filter(function(product) {
            return product.category.toLowerCase() === category.toLowerCase();
        });

    // displays each matching fragrance
    filteredProducts.forEach(function(product) {

        const productCard = document.createElement("article");
        productCard.className = "product-card";

        // creates the product image and information
        const productImage = document.createElement("img");
        productImage.src = product.image;
        productImage.alt = product.name + " perfume";
        productImage.loading = "lazy";

        // displays a message if an image cannot load
        productImage.onerror = function() {
            this.alt = product.name + " image unavailable";
        };

        const productInfo = document.createElement("div");
        productInfo.className = "product-info";

        const categoryName = document.createElement("p");
        categoryName.className = "product-category";
        categoryName.textContent = product.category;

        const productName = document.createElement("h3");
        productName.textContent = product.name;

        const description = document.createElement("p");
        description.className = "product-description";
        description.textContent = product.description;

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent = "$" + product.price.toFixed(2);

        const addButton = document.createElement("button");
        addButton.className = "add-to-cart";
        addButton.dataset.productId = product.id;
        addButton.textContent = "Add to Cart";

        // adds product information to the card
        productInfo.appendChild(categoryName);
        productInfo.appendChild(productName);
        productInfo.appendChild(description);
        productInfo.appendChild(price);
        productInfo.appendChild(addButton);

        productCard.appendChild(productImage);
        productCard.appendChild(productInfo);

        productList.appendChild(productCard);

    });

    // displays the number of matching fragrances
    const productCount = document.getElementById("product-count");

    if (productCount) {
        productCount.textContent =
            filteredProducts.length + " Fragrances";
    }
}

// handles category button clicks
categoryButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        // removes active styling from every category
        categoryButtons.forEach(function(categoryButton) {
            categoryButton.classList.remove("active");
        });

        // highlights the selected category
        button.classList.add("active");

        // displays products from the selected category
        displayProducts(button.dataset.category);

    });

});

// adds a fragrance to the shopping cart
function addToCart(productId) {

    const selectedProduct = products.find(function(product) {
        return product.id === productId;
    });

    // checks if the product exists
    if (!selectedProduct) {
        return;
    }

    // checks if the product is already in the cart
    const cartItem = cart.find(function(item) {
        return item.id === productId;
    });

    if (cartItem) {
        cartItem.quantity++;
    } else {

        cart.push({
            id: selectedProduct.id,
            name: selectedProduct.name,
            price: selectedProduct.price,
            quantity: 1
        });

    }

    // saves the cart in the browser
    saveCart();

    // updates the cart display
    displayCart();
}

// saves the shopping cart
function saveCart() {
    localStorage.setItem("rubyCart", JSON.stringify(cart));
}

// displays the shopping cart
function displayCart() {

    const cartItems = document.getElementById("cart-items");

    // checks if the cart section exists
    if (!cartItems) {
        return;
    }

    cartItems.innerHTML = "";

    // displays a message when the cart is empty
    if (cart.length === 0) {

        cartItems.innerHTML =
            '<p class="empty-cart">Your shopping cart is empty.</p>';

    }

    // displays each item in the cart
    cart.forEach(function(item) {

        const cartItem = document.createElement("div");
        cartItem.className = "cart-item";

        const itemInfo = document.createElement("div");

        const itemName = document.createElement("h3");
        itemName.textContent = item.name;

        const itemPrice = document.createElement("p");
        itemPrice.textContent =
            "$" + item.price.toFixed(2) + " each";

        itemInfo.appendChild(itemName);
        itemInfo.appendChild(itemPrice);

        const controls = document.createElement("div");
        controls.className = "cart-controls";

        // creates the decrease quantity button
        const decreaseButton = document.createElement("button");
        decreaseButton.textContent = "-";
        decreaseButton.setAttribute("aria-label", "Decrease quantity");

        decreaseButton.addEventListener("click", function() {
            changeQuantity(item.id, -1);
        });

        // displays the current quantity
        const quantity = document.createElement("span");
        quantity.textContent = item.quantity;

        // creates the increase quantity button
        const increaseButton = document.createElement("button");
        increaseButton.textContent = "+";
        increaseButton.setAttribute("aria-label", "Increase quantity");

        increaseButton.addEventListener("click", function() {
            changeQuantity(item.id, 1);
        });

        // creates the remove button
        const removeButton = document.createElement("button");
        removeButton.className = "remove-button";
        removeButton.textContent = "Remove";

        removeButton.addEventListener("click", function() {
            removeFromCart(item.id);
        });

        controls.appendChild(decreaseButton);
        controls.appendChild(quantity);
        controls.appendChild(increaseButton);
        controls.appendChild(removeButton);

        cartItem.appendChild(itemInfo);
        cartItem.appendChild(controls);

        cartItems.appendChild(cartItem);

    });

    // calculates the shopping cart total
    calculateTotal();
}

// changes the quantity of a fragrance
function changeQuantity(productId, amount) {

    const cartItem = cart.find(function(item) {
        return item.id === productId;
    });

    if (cartItem) {

        cartItem.quantity += amount;

        // removes the item if its quantity reaches zero
        if (cartItem.quantity <= 0) {
            removeFromCart(productId);
            return;
        }

    }

    saveCart();
    displayCart();
}

// removes a fragrance from the shopping cart
function removeFromCart(productId) {

    cart = cart.filter(function(item) {
        return item.id !== productId;
    });

    saveCart();
    displayCart();
}

// calculates the shopping cart total
function calculateTotal() {

    let total = 0;

    cart.forEach(function(item) {
        total += item.price * item.quantity;
    });

    const cartTotal = document.getElementById("cart-total");

    if (cartTotal) {
        cartTotal.textContent = "$" + total.toFixed(2);
    }
}

// handles adding products to the cart
document.addEventListener("click", function(event) {

    if (event.target.classList.contains("add-to-cart")) {

        const productId = Number(event.target.dataset.productId);

        addToCart(productId);
    }

});

// handles the checkout button
const checkoutButton = document.getElementById("checkout-button");

if (checkoutButton) {

    checkoutButton.addEventListener("click", function() {

        const checkoutMessage =
            document.getElementById("checkout-message");

        if (cart.length === 0) {

            checkoutMessage.textContent =
                "Please add a fragrance to your cart before checking out.";

        } else {

            checkoutMessage.textContent =
                "Thank you for shopping with Ruby's Fragrance! Online payment checkout is not set up yet.";

        }

    });

}

// displays products and shopping cart when the page loads
displayProducts("All");
displayCart();
