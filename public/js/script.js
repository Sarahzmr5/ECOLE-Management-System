document.getElementById('registrationForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const form = e.target;
    const submitBtn = form.querySelector('.submit-btn');
    const originalBtnText = submitBtn.innerHTML;

    // Loading state
    submitBtn.innerHTML = 'جاري التسجيل...'; // Inscription en cours...
    submitBtn.disabled = true;

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    data.subjects = formData.getAll('subjects');

    // Combine Date and Place of Birth for the database
    if (data.dob && data.pob) {
        data.dob_place = `${data.dob} بـ ${data.pob}`;
    }

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok && result.success) {
            Swal.fire({
                title: 'اكتمل التسجيل', // Inscription terminée
                text: 'تم إرسال بيانات التسجيل بنجاح.', // Les données d\'inscription ont été envoyées avec succès.
                icon: 'success',
                confirmButtonText: 'حسناً', // OK
                confirmButtonColor: '#0b4b8a'
            }).then(() => {
                form.reset();
            });
        } else {
            throw new Error(result.message || 'حدث خطأ غير معروف'); // Erreur inconnue
        }
    } catch (error) {
         Swal.fire({
            title: 'خطأ!', // Erreur!
            text: error.message,
            icon: 'error',
            confirmButtonText: 'إلغاء', // Annuler
            confirmButtonColor: '#ef4444'
        });
    } finally {
        // Reset button state
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
    }
});
