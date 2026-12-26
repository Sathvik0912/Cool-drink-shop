// images.js

function productImagePicker(currentImage = "") {
    return new Promise((resolve) => {
        let selectedImage = currentImage;
        let selectedFilename = "";

        const container = document.createElement("div");

        container.innerHTML = `
            <style>
                .product-image-picker {
                    width: 100%;
                    margin: 12px 0;
                    font-family: Arial, sans-serif;
                }

                .product-image-drop {
                    border: 2px dashed #aaa;
                    border-radius: 12px;
                    padding: 22px;
                    text-align: center;
                    cursor: pointer;
                    background: #fafafa;
                    transition: 0.2s;
                }

                .product-image-drop.dragover {
                    border-color: #2563eb;
                    background: #eff6ff;
                }

                .product-image-preview {
                    display: none;
                    width: 130px;
                    height: 130px;
                    object-fit: contain;
                    margin: 12px auto;
                    border-radius: 8px;
                    border: 1px solid #ddd;
                    background: white;
                }

                .product-image-actions {
                    display: flex;
                    justify-content: center;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-top: 12px;
                }

                .product-image-actions button {
                    padding: 9px 14px;
                    border: 1px solid #ccc;
                    border-radius: 7px;
                    background: white;
                    cursor: pointer;
                }

                .product-image-actions button:hover {
                    background: #eee;
                }

                .product-image-name {
                    font-size: 12px;
                    color: #555;
                    overflow-wrap: anywhere;
                    text-align: center;
                    margin-top: 8px;
                }
            </style>

            <div class="product-image-picker">
                <div class="product-image-drop" tabindex="0" role="button">
                    <strong>Product Image</strong>
                    <p>Drag and drop an image here</p>
                    <p>or click to select from your computer</p>
                </div>

                <input type="file" accept="image/*" hidden>

                <img class="product-image-preview" alt="Product preview">

                <div class="product-image-name"></div>

                <div class="product-image-actions">
                    <button type="button" class="choose-image">
                        Select Image
                    </button>

                    <button type="button" class="remove-image">
                        Remove Image
                    </button>
                </div>
            </div>
        `;

        const dropArea = container.querySelector(".product-image-drop");
        const fileInput = container.querySelector('input[type="file"]');
        const preview = container.querySelector(".product-image-preview");
        const nameLabel = container.querySelector(".product-image-name");

        function displayImage(source, name = "Current product image") {
            selectedImage = source;
            preview.src = source;
            preview.style.display = source ? "block" : "none";
            nameLabel.textContent = source ? name : "No image selected";
        }

        function selectFile(file) {
            if (!file) return;

            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp",
                "image/gif",
                "image/avif"
            ];

            if (!allowedTypes.includes(file.type)) {
                alert("Please select a JPG, PNG, WEBP, GIF, or AVIF image.");
                return;
            }

            if (file.size > 10 * 1024 * 1024) {
                alert("Image size must be 10 MB or less.");
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
    selectedFilename = file.name;
    displayImage(reader.result, file.name);
};

            reader.onerror = () => {
                alert("Unable to read this image.");
            };

            reader.readAsDataURL(file);
        }

        dropArea.addEventListener("click", () => fileInput.click());

        dropArea.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInput.click();
            }
        });

        container.querySelector(".choose-image").addEventListener(
            "click",
            () => fileInput.click()
        );

        fileInput.addEventListener("change", () => {
            selectFile(fileInput.files[0]);
            fileInput.value = "";
        });

        ["dragenter", "dragover"].forEach((eventName) => {
            dropArea.addEventListener(eventName, (event) => {
                event.preventDefault();
                dropArea.classList.add("dragover");
            });
        });

        ["dragleave", "drop"].forEach((eventName) => {
            dropArea.addEventListener(eventName, (event) => {
                event.preventDefault();
                dropArea.classList.remove("dragover");
            });
        });

        dropArea.addEventListener("drop", (event) => {
            selectFile(event.dataTransfer.files[0]);
        });

        container.querySelector(".remove-image").addEventListener(
    "click",
    () => {
        selectedImage = "";
        selectedFilename = "";
        preview.removeAttribute("src");
        preview.style.display = "none";
        nameLabel.textContent = "No image selected";
    }
);

        container.getImage = () => selectedImage;
container.getFilename = () => selectedFilename;
container.imageChanged = () => selectedImage !== currentImage;

        container.destroy = () => container.remove();

        if (currentImage) {
            displayImage(currentImage);
        } else {
            nameLabel.textContent = "No image selected";
        }

        resolve(container);
    });
}