import axios from "axios";

const BASE = "http://192.168.0.200:9000/v1/chat/completions";

const pipeline = [
    "nemotron-3-nano-4b:planner",
    "nemotron-3-nano-4b:2coder",
    "nemotron-3-nano-4b:3:critic",
    "nemotron-3-nano-4b:4:finalizer"
];

const call = async (model, input) => {
    const res = await axios.post(BASE, {
        model,
        messages: [{role: "user", content: input}]
    });
    return res.data.choices[0].message.content;
};

export async function run(task) {
    let context = task;

    for (const step of pipeline) {
        const [model, role] = step.split(":");

        context = await call(model, `${role.toUpperCase()}:\n${context}`);
    }

    return context;
}

// example run
run("Build a REST API for notes").then(console.log);