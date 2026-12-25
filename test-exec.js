const executeCpp = require('./executor');

const code = `
#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    cout << " ";
    while(true){
    }
    return 0;
}
`;

async function main() {
    const result = await executeCpp(code, "10 20");

    console.log(result);
}

main().catch(console.error);