const sendData = async (data, link, seterror, navigate, setLoad) => {
  let token = localStorage.getItem("tokenuserin");

  for (let [key, value] of data.entries()) {
    console.log(key, value);

    // If it's a file, log some properties
    if (value instanceof File) {
      console.log("File detected:", value.name, value.size, value.type);
    }
  }

  let reqOpt = {
    method: "POST",
    body: data,
    headers: { tokenuser: token },
  };

  try {
    let result = await fetch(
      `${import.meta.env.VITE_BACKEND_URL}${link}`,
      reqOpt
    );

    if (!result.ok) {
      setLoad(false);
      let response = await result.json();
      console.log("Error Response:", response);
      if (response.message === "Data Not Present") {
        seterror(true);
        setTimeout(() => {
          seterror(false);
        }, 4000);
      }
    } else {
      navigate("/user/dashboard");
    }
  } catch (error) {
    console.log(error);
  }
};

export default sendData;
