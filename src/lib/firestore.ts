import { collection, addDoc, getDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import type { Recipe } from "./types";

export async function addRecipe(recipe: Omit<Recipe, 'id' | 'createdAt'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, "recipes"), {
      ...recipe,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding document: ", e);
    throw new Error("Could not save recipe to database.");
  }
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  try {
    const docRef = doc(db, "recipes", id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      // Note: Firestore timestamps need to be handled carefully if you need to serialize them
      return { id: docSnap.id, ...data } as Recipe;
    } else {
      console.log("No such document!");
      return null;
    }
  } catch (e) {
    console.error("Error getting document:", e);
    throw new Error("Could not retrieve recipe from database.");
  }
}
