export const getVillageAssistantResponse = async (userPrompt: string): Promise<string> => {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: userPrompt }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      return data.error || "Désolé, je rencontre une difficulté technique pour répondre à votre question. Veuillez essayer plus tard.";
    }

    const data = await response.json();
    return data.text || "Désolé, aucune réponse n'a été reçue.";
  } catch (error) {
    console.error("Assistant Error:", error);
    return "Désolé, je rencontre une difficulté technique pour répondre à votre question. Veuillez essayer plus tard.";
  }
};
